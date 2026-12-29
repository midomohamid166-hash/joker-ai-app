import json, os, pathlib, subprocess, time
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(os.environ.get("GITHUB_WORKSPACE", ".")).resolve()
OUT = ROOT / "video-studio-test-output"
OUT.mkdir(exist_ok=True)
def run(cmd):
    subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)

# Deterministic local media fixtures; FFmpeg only prepares inputs/probes output.
run(["ffmpeg","-y","-f","lavfi","-i","color=c=0x34205e:s=640x360:r=30:d=3","-an","-c:v","libx264","-pix_fmt","yuv420p",str(OUT/"clip-one.mp4")])
run(["ffmpeg","-y","-f","lavfi","-i","color=c=0x15566c:s=640x360:r=30:d=3","-an","-c:v","libx264","-pix_fmt","yuv420p",str(OUT/"clip-two.mp4")])
run(["ffmpeg","-y","-f","lavfi","-i","sine=frequency=440:sample_rate=44100:duration=8","-c:a","libmp3lame","-q:a","4",str(OUT/"music.mp3")])

errors=[]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True, args=["--autoplay-policy=no-user-gesture-required"])
    context=browser.new_context(viewport={"width":390,"height":844}, device_scale_factor=1, is_mobile=True, has_touch=True, accept_downloads=True)
    page=context.new_page()
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append("console: "+m.text) if m.type=="error" else None)
    page.goto("http://127.0.0.1:8000/video-studio.html", wait_until="networkidle")
    assert page.title(), "Studio page did not load"
    assert page.locator("#screen").is_visible(), "Editor canvas missing"
    page.locator("#files").set_input_files([
        {"name":"clip-one.mp4","mimeType":"video/mp4","buffer":(OUT/"clip-one.mp4").read_bytes()},
        {"name":"clip-two.mp4","mimeType":"video/mp4","buffer":(OUT/"clip-two.mp4").read_bytes()},
        {"name":"music.mp3","mimeType":"audio/mpeg","buffer":(OUT/"music.mp3").read_bytes()},
    ])
    page.wait_for_function("document.querySelectorAll('#videoTrack .segment').length === 2 && document.querySelectorAll('#audioTrack .segment').length === 1", timeout=20000)
    # Cut: split the first 3-second clip at 1s, then remove its first segment.
    page.locator("#videoTrack .segment").nth(0).click()
    page.wait_for_function("!document.querySelector('#scrub').disabled", timeout=15000)
    page.locator("#scrub").evaluate("(el) => { if (el.disabled) throw new Error(\"Timeline scrubber stayed disabled after metadata/canplay\"); el.value = \"1\"; el.dispatchEvent(new Event(\"input\", {bubbles:true})); }")
    before_split = page.locator("#videoTrack .segment").count()
    assert before_split == 2, f"Expected 2 imported clips before split, got {before_split}"
    page.wait_for_function("!document.querySelector('#split').disabled", timeout=5000)
    assert page.locator("#split").is_enabled(), "Split button did not enable for selected clip and interior playhead"
    page.locator("#split").click()
    page.wait_for_function("document.querySelectorAll('#videoTrack .segment').length === 3")
    after_split = page.locator("#videoTrack .segment").count()
    assert after_split == before_split + 1, f"Split did not create a real segment: before={before_split}, after={after_split}"
    page.locator("#videoTrack .segment").nth(0).click()
    page.locator("#delete").click()
    page.wait_for_function("document.querySelectorAll('#videoTrack .segment').length === 2")
    # Add a title layer; imported music remains on the audio track.
    page.locator("#caption").fill("JOKER STUDIO • MOBILE TEST")
    page.locator("#addText").click()
    page.wait_for_function("document.querySelectorAll('#textTrack .segment').length === 1")
    assert page.locator("#audioTrack .segment").count()==1, "Audio track missing"
    assert page.locator("#export").is_enabled(), "Export button disabled"
    page.screenshot(path=str(OUT/"mobile-editor.png"), full_page=True)
    page.locator("#export").click()
    page.get_by_text("نجح التصدير", exact=False).wait_for(timeout=45000)
    download_link=page.locator('a[download="joker-studio-export.webm"]')
    download_link.wait_for(state="visible", timeout=10000)
    with page.expect_download(timeout=15000) as dlinfo:
        download_link.click()
    download=dlinfo.value
    target=OUT/"joker-studio-export.webm"
    download.save_as(str(target))
    page.screenshot(path=str(OUT/"mobile-export-success.png"), full_page=True)
    browser.close()

if errors:
    raise AssertionError("Browser errors: "+" | ".join(errors))
export_path=OUT/"joker-studio-export.webm"
probe=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration,size,format_name:stream=codec_type,width,height,codec_name,duration,avg_frame_rate,nb_frames","-of","json",str(export_path)],text=True))
streams=probe.get("streams",[])
video=next((s for s in streams if s.get("codec_type")=="video"),None)
audio=next((s for s in streams if s.get("codec_type")=="audio"),None)
assert video and audio, f"Expected video+audio streams; got {streams}"
assert video.get("width")==1280 and video.get("height")==720, f"Unexpected output dimensions: {video}"
# Prefer container/stream durations. If WebM omits them, count decoded video frames and divide by the stream frame rate.
duration_candidates=[]
for raw in [probe.get("format",{}).get("duration"),video.get("duration"),audio.get("duration")]:
    try:
        value=float(raw)
        if value>0: duration_candidates.append(value)
    except (TypeError,ValueError): pass
duration=max(duration_candidates,default=0.0)
duration_source="format/stream duration" if duration>0 else ""
if duration<=0:
    counted=json.loads(subprocess.check_output(["ffprobe","-v","error","-count_frames","-select_streams","v:0","-show_entries","stream=nb_read_frames,avg_frame_rate,r_frame_rate","-of","json",str(export_path)],text=True))
    vs=counted.get("streams",[{}])[0]
    frames=int(vs.get("nb_read_frames") or 0)
    rate=vs.get("avg_frame_rate") or vs.get("r_frame_rate") or "0/1"
    num,den=(float(x) for x in rate.split("/",1))
    fps=num/den if den else 0
    assert frames>0 and fps>0, f"Cannot calculate duration from decoded frames: frames={frames}, fps={fps}"
    duration=frames/fps
    duration_source="decoded video frames / frame rate"
# After splitting 3s clip at 1s and removing the first 1s segment, expected timeline is 2s + 3s = 5s.
expected_duration=5.0
tolerance=0.8
assert abs(duration-expected_duration)<=tolerance, f"Export duration {duration:.3f}s outside expected {expected_duration:.1f}s ±{tolerance:.1f}s ({duration_source})"
size=export_path.stat().st_size
# Decode the entire exported file to prove it is playable; fail on any decoder error.
run(["ffmpeg","-v","error","-xerror","-i",str(export_path),"-f","null","-"])
report={"result":"PASS","viewport":"390x844","input_videos":["clip-one.mp4","clip-two.mp4"],"split_button_enabled_and_clicked":True,"segments_before_split":before_split,"segments_after_split":after_split,"cut":"split first clip at 1s and removed first segment","title":"JOKER STUDIO • MOBILE TEST","audio":"music.mp3","export":"MediaRecorder WebM via editor Export button","duration_seconds":round(duration,3),"duration_source":duration_source,"expected_duration_seconds":expected_duration,"duration_tolerance_seconds":tolerance,"width":video["width"],"height":video["height"],"size_bytes":size,"size_mib":round(size/1048576,3),"video_codec":video.get("codec_name"),"audio_codec":audio.get("codec_name"),"browser_errors":errors}
(OUT/"report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(json.dumps(report,ensure_ascii=False))
