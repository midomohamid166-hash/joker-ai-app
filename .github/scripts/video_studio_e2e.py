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
probe=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=size,format_name:stream=codec_type,width,height,codec_name","-of","json",str(OUT/"joker-studio-export.webm")],text=True))
streams=probe.get("streams",[])
video=next((s for s in streams if s.get("codec_type")=="video"),None)
audio=next((s for s in streams if s.get("codec_type")=="audio"),None)
packets=json.loads(subprocess.check_output(["ffprobe","-v","error","-select_streams","v:0","-show_packets","-show_entries","packet=pts_time,duration_time","-of","json",str(OUT/"joker-studio-export.webm")],text=True)).get("packets",[])
packet_ends=[float(p["pts_time"])+float(p.get("duration_time","0")) for p in packets if p.get("pts_time") is not None]
duration=max(packet_ends,default=0.0)
size=(OUT/"joker-studio-export.webm").stat().st_size
assert video and audio, f"Expected video+audio streams; got {streams}"
assert duration>=4.5, f"Export unexpectedly short: {duration}"
assert video.get("width")==1280 and video.get("height")==720, f"Unexpected output dimensions: {video}"
# Decode the complete exported file; this verifies that the container is playable, not merely non-empty.
run(["ffmpeg","-v","error","-i",str(OUT/"joker-studio-export.webm"),"-f","null","-"])
report={"result":"PASS","viewport":"390x844","input_videos":["clip-one.mp4","clip-two.mp4"],"split_button_enabled_and_clicked":True,"segments_before_split":before_split,"segments_after_split":after_split,"cut":"split first clip at 1s and removed first segment","title":"JOKER STUDIO • MOBILE TEST","audio":"music.mp3","export":"MediaRecorder WebM via editor Export button","duration_seconds":round(duration,3),"width":video["width"],"height":video["height"],"size_bytes":size,"size_mib":round(size/1048576,3),"video_codec":video.get("codec_name"),"audio_codec":audio.get("codec_name"),"browser_errors":errors}
(OUT/"report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(json.dumps(report,ensure_ascii=False))
