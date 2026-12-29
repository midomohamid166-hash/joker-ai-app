import json, os, pathlib, statistics, subprocess, time
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(os.environ.get("GITHUB_WORKSPACE", ".")).resolve()
OUT = ROOT / "video-studio-test-output"
OUT.mkdir(exist_ok=True)

def run(cmd):
    subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)

def probe_json(args):
    return json.loads(subprocess.check_output(["ffprobe", "-v", "error", *args, "-of", "json", str(export_path)], text=True))

# Deterministic local media fixtures; FFmpeg only prepares inputs/probes output.
run(["ffmpeg","-y","-f","lavfi","-i","color=c=0x34205e:s=640x360:r=30:d=3","-vf","drawbox=x=250:y=110:w=140:h=140:color=0xffcc33:t=fill,drawbox=x=30:y=30:w=90:h=70:color=0x28bfff:t=fill","-an","-c:v","libx264","-pix_fmt","yuv420p",str(OUT/"clip-one.mp4")])
run(["ffmpeg","-y","-f","lavfi","-i","color=c=0x15566c:s=640x360:r=30:d=3","-vf","drawbox=x=250:y=110:w=140:h=140:color=0xff5533:t=fill,drawbox=x=30:y=30:w=90:h=70:color=0x9aff33:t=fill","-an","-c:v","libx264","-pix_fmt","yuv420p",str(OUT/"clip-two.mp4")])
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
    layout = page.evaluate("""() => {
      const rect = (selector) => { const e=document.querySelector(selector); const r=e.getBoundingClientRect(); return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height}; };
      const header=rect('.top'), main=rect('main'), viewer=rect('.viewer');
      const buttons=[...document.querySelectorAll('button')].filter(b=>b.getClientRects().length && !b.closest('.track'));
      return {
        viewportWidth:innerWidth, documentWidth:document.documentElement.scrollWidth,
        headerPosition:getComputedStyle(document.querySelector('.top')).position,
        header, main, viewer,
        viewerRatio:viewer.width/viewer.height,
        actionCounts:{import:document.querySelectorAll('#import').length,play:document.querySelectorAll('#play').length,export:document.querySelectorAll('#export').length},
        shortButtons:buttons.filter(b=>b.getBoundingClientRect().height<47).map(b=>b.id||b.textContent.trim()),
        clippedButtons:buttons.filter(b=>b.scrollWidth>b.clientWidth+2).map(b=>b.id||b.textContent.trim())
      };
    }""")
    assert layout["documentWidth"] <= layout["viewportWidth"], f"Horizontal overflow on mobile: {layout}"
    assert layout["headerPosition"] not in ("fixed", "sticky"), f"Header still overlays the editor: {layout}"
    assert layout["header"]["bottom"] <= layout["main"]["top"] + 1, f"Header overlaps main content: {layout}"
    assert abs(layout["viewerRatio"] - 16/9) < 0.03, f"Preview is not 16:9: {layout}"
    assert layout["actionCounts"] == {"import":1,"play":1,"export":1}, f"Duplicate editor actions: {layout}"
    assert not layout["shortButtons"], f"Buttons below 48px: {layout['shortButtons']}"
    assert not layout["clippedButtons"], f"Button labels clipped/wrapped: {layout['clippedButtons']}"
    assert page.locator(".tool-tab").count() == 4, "Contextual tool tabs missing"
    page.locator("#files").set_input_files([
        {"name":"clip-one.mp4","mimeType":"video/mp4","buffer":(OUT/"clip-one.mp4").read_bytes()},
        {"name":"clip-two.mp4","mimeType":"video/mp4","buffer":(OUT/"clip-two.mp4").read_bytes()},
        {"name":"music.mp3","mimeType":"audio/mpeg","buffer":(OUT/"music.mp3").read_bytes()},
    ])
    page.wait_for_function("document.querySelectorAll('#videoTrack .segment').length === 2 && document.querySelectorAll('#audioTrack .segment').length === 1", timeout=20000)
    page.wait_for_function("[...document.querySelectorAll('#videoTrack canvas.segment-thumb')].length === 2 && [...document.querySelectorAll('#videoTrack canvas.segment-thumb')].every(c => c.dataset.thumbnailReady === 'true')", timeout=15000)
    thumbnail_check = page.evaluate("""() => [...document.querySelectorAll('#videoTrack canvas.segment-thumb')].map(c => ({ready:c.dataset.thumbnailReady === 'true', pixel:[...c.getContext('2d').getImageData(Math.floor(c.width/2),Math.floor(c.height/2),1,1).data]}))""")
    expected_thumbnail_rgb = [(255,204,51),(255,85,51)]
    assert len(thumbnail_check)==2 and all(x['ready'] and sum(x['pixel'][:3])>200 for x in thumbnail_check), f"Video thumbnails are blank or near-black: {thumbnail_check}"
    assert all(sum(abs(thumbnail_check[i]['pixel'][j]-expected_thumbnail_rgb[i][j]) for j in range(3))<75 for i in range(2)), f"Video thumbnails do not match decoded frames from the two distinct source clips: {thumbnail_check}"
    page.wait_for_function("""() => {
      const c=document.querySelector('#screen'), x=c.getContext('2d');
      const p=x.getImageData(Math.floor(c.width/2),Math.floor(c.height/2),1,1).data;
      return document.querySelector('#empty').classList.contains('hidden') && p[0]>220 && p[1]>160 && p[2]<100;
    }""", timeout=15000)
    preview = page.evaluate("""() => ({
      emptyHidden:document.querySelector('#empty').classList.contains('hidden'),
      pixel:[...document.querySelector('#screen').getContext('2d').getImageData(640,360,1,1).data],
      clock:document.querySelector('#time').textContent.trim()
    })""")
    assert preview['emptyHidden'], f"Preview still shows empty state: {preview}"
    assert preview['pixel'][0]>220 and preview['pixel'][1]>160 and preview['pixel'][2]<100, f"Preview canvas has no decoded frame: {preview}"
    assert preview['clock'] == '00:00 / 00:06', f"Project clock incorrect: {preview}"
    page.locator("#videoTrack .segment").nth(0).click()
    page.wait_for_function("!document.querySelector('#scrub').disabled", timeout=15000)
    page.locator("#scrub").evaluate("(el) => { if (el.disabled) throw new Error(\"Timeline scrubber stayed disabled after metadata/canplay\"); el.value = \"1\"; el.dispatchEvent(new Event(\"input\", {bubbles:true})); }")
    assert page.locator('#time').inner_text() == '00:01 / 00:06', f"Clock failed to follow playhead: {page.locator('#time').inner_text()}"
    page.screenshot(path=str(OUT/"mobile-editor-before-split.png"), full_page=True)
    before_split = page.locator("#videoTrack .segment").count()
    assert before_split == 2, f"Expected 2 imported clips before split, got {before_split}"
    page.wait_for_function("!document.querySelector('#split').disabled", timeout=5000)
    assert page.locator("#split").is_enabled(), "Split button did not enable for selected clip and interior playhead"
    page.locator("#split").click()
    try:
        page.wait_for_function("document.querySelectorAll('#videoTrack .segment').length === 3", timeout=5000)
    except Exception as exc:
        page.screenshot(path=str(OUT/"mobile-editor-split-failure.png"), full_page=True)
        diagnostic = page.evaluate("""() => ({
          status:document.querySelector('#status')?.textContent,
          scrub:document.querySelector('#scrub')?.value,
          scrubDisabled:document.querySelector('#scrub')?.disabled,
          splitDisabled:document.querySelector('#split')?.disabled,
          selected:document.querySelector('#selected')?.textContent,
          segments:document.querySelectorAll('#videoTrack .segment').length
        })""")
        raise AssertionError(f"Split did not create a third segment; diagnostic={diagnostic}; cause={exc}") from exc
    after_split = page.locator("#videoTrack .segment").count()
    assert after_split == before_split + 1, f"Split did not create a real segment: before={before_split}, after={after_split}"
    page.locator("#videoTrack .segment").nth(0).click()
    page.locator("#delete").click()
    page.wait_for_function("document.querySelectorAll('#videoTrack .segment').length === 2")
    page.locator(".tool-tab[data-tab=\"text\"]").click()
    page.locator("#caption").fill("JOKER STUDIO • MOBILE TEST")
    page.locator("#addText").click()
    page.wait_for_function("document.querySelectorAll('#textTrack .segment').length === 1")
    page.wait_for_function("document.querySelector('#time').textContent.trim() === '00:00 / 00:05'", timeout=5000)
    assert page.locator('#time').inner_text() == '00:00 / 00:05', f"Clock incorrect after selecting/deleting the first split segment: {page.locator('#time').inner_text()}"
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
    export_path=OUT/"joker-studio-export.webm"
    download.save_as(str(export_path))
    page.screenshot(path=str(OUT/"mobile-export-success.png"), full_page=True)
    browser.close()

if errors:
    raise AssertionError("Browser errors: "+" | ".join(errors))

probe=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration,size,format_name:stream=codec_type,width,height,codec_name,duration,duration_ts,time_base,sample_rate,channels,avg_frame_rate,nb_frames","-of","json",str(export_path)],text=True))
streams=probe.get("streams",[])
video=next((s for s in streams if s.get("codec_type")=="video"),None)
audio=next((s for s in streams if s.get("codec_type")=="audio"),None)
assert video and audio, f"Expected video+audio streams; got {streams}"
assert video.get("width")==1280 and video.get("height")==720, f"Unexpected output dimensions: {video}"

# Determine video duration from actual decoded frame timestamps, not a possibly-zero WebM FPS field.
frame_data=json.loads(subprocess.check_output(["ffprobe","-v","error","-select_streams","v:0","-show_frames","-show_entries","frame=best_effort_timestamp_time,pkt_pts_time,pkt_duration_time","-of","json",str(export_path)],text=True))
timestamps=[]
frame_durations=[]
for frame in frame_data.get("frames",[]):
    raw=frame.get("best_effort_timestamp_time")
    if raw in (None,"N/A"):
        raw=frame.get("pkt_pts_time")
    try:
        t=float(raw)
        if t>=0: timestamps.append(t)
    except (TypeError,ValueError):
        pass
    try:
        d=float(frame.get("pkt_duration_time"))
        if d>0: frame_durations.append(d)
    except (TypeError,ValueError):
        pass

duration=0.0
duration_source=""
frame_step=statistics.median(frame_durations) if frame_durations else 0.0
if len(timestamps)>=2:
    deltas=[b-a for a,b in zip(sorted(timestamps),sorted(timestamps)[1:]) if b>a]
    if frame_step<=0 and deltas:
        frame_step=statistics.median(deltas)
    # A time-base tick is not a frame duration. Prefer a valid frame rate.
    if frame_step<=0:
        for rate in (video.get("avg_frame_rate"), video.get("r_frame_rate")):
            try:
                n,d=(float(x) for x in (rate or "0/1").split("/",1))
                if n>0 and d>0:
                    frame_step=d/n
                    break
            except (TypeError,ValueError):
                continue
    if frame_step>0:
        duration=max(timestamps)-min(timestamps)+frame_step
        duration_source=f"decoded frame timestamps (first={min(timestamps):.6f}s, last={max(timestamps):.6f}s, frame_step={frame_step:.6f}s)"
if duration<=0 and video.get("duration_ts") and video.get("time_base"):
    n,d=(float(x) for x in video["time_base"].split("/",1))
    if d:
        duration=float(video["duration_ts"])*n/d
        if duration>0: duration_source="video duration_ts × time_base"
if duration<=0:
    rate=video.get("avg_frame_rate") or video.get("r_frame_rate") or "0/1"
    n,d=(float(x) for x in rate.split("/",1))
    fps=n/d if d else 0
    if fps>0 and len(timestamps)>0:
        duration=len(timestamps)/fps
        duration_source=f"decoded frame count / positive FPS fallback ({len(timestamps)} frames / {fps:.6f} fps)"
assert duration>0, f"Unable to calculate video duration: decoded_timestamp_count={len(timestamps)}, duration_ts={video.get('duration_ts')}, time_base={video.get('time_base')}, avg_frame_rate={video.get('avg_frame_rate')}"

expected_duration=5.0
tolerance=0.8
assert abs(duration-expected_duration)<=tolerance, f"Export duration {duration:.3f}s outside expected {expected_duration:.1f}s ±{tolerance:.1f}s ({duration_source})"

# Decode video independently and audio independently so a final Opus packet warning can be diagnosed.
video_decode=subprocess.run(["ffmpeg","-v","error","-xerror","-i",str(export_path),"-map","0:v:0","-an","-f","null","-"],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
assert video_decode.returncode==0, f"Video decode failed: {video_decode.stderr[-3000:]}"

audio_decode=subprocess.run(["ffmpeg","-v","warning","-i",str(export_path),"-map","0:a:0","-vn","-f","s16le","-acodec","pcm_s16le","pipe:1"],stdout=subprocess.PIPE,stderr=subprocess.PIPE)
# Correct the no-video option if a platform's FFmpeg rejects the shorthand.
if audio_decode.returncode != 0 and b"Unrecognized option 'vn'" in audio_decode.stderr:
    audio_decode=subprocess.run(["ffmpeg","-v","warning","-i",str(export_path),"-map","0:a:0","-vn","-f","s16le","-acodec","pcm_s16le","pipe:1"],stdout=subprocess.PIPE,stderr=subprocess.PIPE)
assert audio.get("sample_rate") and audio.get("channels"), f"Audio stream lacks sample rate/channels: {audio}"
sample_rate=int(audio["sample_rate"])
channels=int(audio["channels"])
bytes_per_sample=2
decoded_samples=len(audio_decode.stdout)//(channels*bytes_per_sample)
audio_duration=decoded_samples/sample_rate
audio_log=audio_decode.stderr.decode("utf-8",errors="replace")
audio_error_lines=[line for line in audio_log.splitlines() if "error" in line.lower() or "invalid" in line.lower() or "corrupt" in line.lower()]
audio_packets=json.loads(subprocess.check_output(["ffprobe","-v","error","-select_streams","a:0","-show_packets","-show_entries","packet=pts_time,duration_time,size,flags","-of","json",str(export_path)],text=True)).get("packets",[])
packet_ends=[]
for packet in audio_packets:
    try:
        pts=float(packet.get("pts_time"))
        pd=float(packet.get("duration_time") or 0)
        packet_ends.append(pts+pd)
    except (TypeError,ValueError):
        pass
last_packet_end=max(packet_ends,default=0.0)
opus_warning=any("opus packet header" in line.lower() for line in audio_error_lines)
audio_tail_truncated=False
audio_status="clean"
if opus_warning:
    # Treat as a truncated final MediaRecorder packet only when decoding produced a near-complete
    # audio track and the warning is confined to the packet at the very end of the stream.
    tail_gap=last_packet_end-audio_duration
    audio_tail_truncated=(audio_decode.returncode==0 and audio_duration>=expected_duration-tolerance and
                          last_packet_end>0 and tail_gap>=-0.12 and tail_gap<=0.35)
    audio_status="final Opus packet appears truncated" if audio_tail_truncated else "audio decode corruption/error"
elif audio_decode.returncode != 0 or audio_duration<expected_duration-tolerance:
    audio_status="audio decode failure or incomplete decoded audio"
# Measure audible activity at a fixed -60 dBFS threshold (all channels).
import array, sys
pcm=array.array('h',audio_decode.stdout)
if sys.byteorder!='little': pcm.byteswap()
threshold=33
first=last=None
for n in range(decoded_samples):
    if any(abs(pcm[n*channels+c])>threshold for c in range(channels)):
        if first is None: first=n
        last=n
activity={"threshold_dbfs":-60,"first_non_silent_seconds":None if first is None else first/sample_rate,"last_non_silent_seconds":None if last is None else last/sample_rate,"leading_silence_seconds":None if first is None else first/sample_rate,"trailing_silence_seconds":None if last is None else (decoded_samples-1-last)/sample_rate,"decoded_duration_seconds":audio_duration,"project_duration_seconds":expected_duration,"duration_difference_seconds":audio_duration-expected_duration,"decode_status":audio_status,"errors":audio_error_lines}
(OUT/"audio-measurements.json").write_text(json.dumps(activity,indent=2))
print("AUDIO_MEASUREMENTS",json.dumps(activity))
assert decoded_samples>0, f"Audio decoder produced no PCM samples; stderr={audio_log[-2500:]}"
assert audio_duration>=expected_duration-tolerance, f"Decoded audio too short: {audio_duration:.3f}s; expected at least {expected_duration-tolerance:.1f}s; status={audio_status}"
last_packet=audio_packets[-1] if audio_packets else {}
print("LAST_OPUS_PACKET",json.dumps(last_packet),"DECODE_LOG",repr(audio_log))
if opus_warning:
    assert audio_decode.returncode==0 and audio_tail_truncated and first is not None and last is not None, f"Unacceptable audio decode: {audio_status}; {audio_log}"
    assert abs(audio_duration-expected_duration)<=0.15 and last/sample_rate>=expected_duration-0.10, f"Incomplete audio: {activity}"
    assert all("opus packet header" in line.lower() for line in audio_error_lines), f"Other decode errors: {audio_error_lines}"
    audio_status="browser recording limitation: Opus header warning; full PCM decoded and audible through project end"
else:
    assert audio_status=="clean", f"Audio decode validation failed: {audio_status}; stderr={audio_log[-2500:]}"

size=export_path.stat().st_size
report={"result":"PASS","viewport":"390x844","input_videos":["clip-one.mp4","clip-two.mp4"],"split_button_enabled_and_clicked":True,"segments_before_split":before_split,"segments_after_split":after_split,"cut":"split first clip at 1s and removed first segment","title":"JOKER STUDIO • MOBILE TEST","audio":"music.mp3","export":"MediaRecorder WebM via editor Export button","video_duration_seconds":round(duration,3),"duration_source":duration_source,"expected_duration_seconds":expected_duration,"duration_tolerance_seconds":tolerance,"width":video["width"],"height":video["height"],"size_bytes":size,"size_mib":round(size/1048576,3),"video_codec":video.get("codec_name"),"audio_codec":audio.get("codec_name"),"audio_decode":{"status":audio_status,"return_code":audio_decode.returncode,"decoded_samples_per_channel":decoded_samples,"sample_rate":sample_rate,"channels":channels,"duration_seconds":round(audio_duration,3),"packet_count":len(audio_packets),"last_packet":last_packet,"decoder_stderr":audio_log,"last_packet_end_seconds":round(last_packet_end,3),"opus_header_warning":opus_warning,"error_lines":audio_error_lines},"video_decode":"complete stream decoded without errors","browser_errors":errors}
(OUT/"report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(json.dumps(report,ensure_ascii=False))
