import json, os, math, wave, struct, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path("cartoon-test-output");out.mkdir(exist_ok=True)
for i,freq in enumerate([220,440]):
    with wave.open(str(out/f"voice{i}.wav"),"wb") as w:
        w.setparams((1,2,48000,0,"NONE","not compressed"))
        w.writeframes(b"".join(struct.pack("<h",int(9000*math.sin(2*math.pi*freq*n/48000))) for n in range(48000)))
errors=[]
with sync_playwright() as p:
    browser=p.chromium.launch(args=["--no-sandbox","--autoplay-policy=no-user-gesture-required"])
    page=browser.new_page(viewport={"width":390,"height":844},device_scale_factor=1,accept_downloads=True)
    page.on("pageerror",lambda e: errors.append(str(e)))
    def ai_fixture(route):
        req=route.request.post_data_json
        content=req["messages"][-1]["content"]
        if "خلفية مكان" in content:
            shapes=[{"type":"rect","x":0,"y":0,"w":480,"h":270,"color":"#101b40"},{"type":"ellipse","x":300,"y":20,"w":70,"h":70,"color":"#ffe29a"}]
            reply={"shapes":shapes}
        elif "عدّل الرسمة" in content or "عدّل الخلفية" in content:
            reply={"filter":"saturate","shapes":[{"type":"ellipse","x":100,"y":100,"w":80,"h":80,"color":"#ff3366"}]}
        else:
            reply={"shapes":[{"type":"rect","x":100,"y":120,"w":280,"h":240,"color":"#28bfff"},{"type":"ellipse","x":200,"y":160,"w":80,"h":80,"color":"#172039"}]}
        route.fulfill(json={"ok":True,"reply":json.dumps(reply)})
    page.route("**/api/chat",ai_fixture)
    page.goto("http://127.0.0.1:8000/cartoon-studio.html")
    page.locator("#library button").nth(1).click()
    page.locator("#addActor").click()
    page.screenshot(path=str(out/"01-library.png"),full_page=False)
    page.locator("#drawTab").click()
    c=page.locator("#draw");c.scroll_into_view_if_needed();r=c.bounding_box()
    page.mouse.move(r["x"]+30,r["y"]+40);page.mouse.down();page.mouse.move(r["x"]+140,r["y"]+150,steps=12);page.mouse.up()
    page.screenshot(path=str(out/"02-drawing.png"),full_page=False)
    page.locator("#saveDrawing").click();page.locator("#chooseTab").click()
    page.locator("#addActor").click()
    page.locator("#actorSelect").select_option("1")
    page.locator("#pose").select_option(label="يلوح")
    page.locator("#move").select_option(label="قفز")
    page.locator("#bg").select_option(label="غابة")
    page.locator("#duration").fill("3");page.locator("#duration").dispatch_event("change")
    for i in range(2):
        page.locator("#actorSelect").select_option(str(i+1))
        page.locator("#voice").select_option(str(i))
        page.locator("#lineText").fill(["مرحبًا يا صديقي","أهلًا بك"][i])
        page.locator("#lineStart").fill(str(i))
        page.locator("#lineDuration").fill("1")
        page.locator("#lineAudio").set_input_files(str(out/f"voice{i}.wav"))
        page.wait_for_timeout(250)
        page.locator("#addLine").click()
    page.screenshot(path=str(out/"03-motion-dialogue.png"),full_page=False)
    page.locator("#playScene").click();page.wait_for_timeout(3200)
    page.locator("#addScene").click()
    page.locator("#duration").fill("2");page.locator("#duration").dispatch_event("change")
    page.locator("#bg").select_option(label="فضاء")
    page.locator("#descTab").click()
    page.locator("#descText").fill("روبوت صغير أزرق بعين واحدة وجناحين")
    page.locator("#descMake").click()
    page.locator("#artSave").wait_for(state="visible")
    page.wait_for_function("!document.querySelector('#artSave').disabled")
    page.locator("#afterArt").scroll_into_view_if_needed()
    page.screenshot(path=str(out/"05-description.png"))
    assert page.locator("#artSave").is_enabled()
    assert page.locator("#afterArt").evaluate("(c)=>{let d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;return d.some((v,i)=>i%4===3&&v>0)}")
    page.locator("#artSave").click()
    page.locator("#chooseTab").click();page.locator("#addActor").click()
    page.locator("#move").select_option(label="مشي")
    page.locator("#editArt").click()
    page.locator("#artUpload").set_input_files(str(out/"02-drawing.png"))
    page.wait_for_timeout(500)
    page.locator("#editText").fill("تلوين")
    page.locator("#editMake").click()
    page.wait_for_timeout(500)
    assert page.locator("#artSave").is_enabled()
    assert page.evaluate("""()=>{let a=document.querySelector('#beforeArt').getContext('2d').getImageData(0,0,480,480).data,b=document.querySelector('#afterArt').getContext('2d').getImageData(0,0,480,480).data;return a.some((v,i)=>v!==b[i])}""")
    page.locator("#afterArt").scroll_into_view_if_needed()
    page.screenshot(path=str(out/"06-edit.png"))
    page.locator("#artSave").click()
    page.locator("#chooseTab").click();page.locator("#addActor").click()
    page.locator("#move").select_option(label="قفز")
    page.locator("#bgPrompt").fill("غابة بالليل فيها قمر")
    page.locator("#bgMake").click();page.wait_for_function("document.querySelector('#bgStatus').textContent.includes('ظهرت')");page.locator("#bgSave").click()
    page.locator("#ratio").select_option("720,1280")
    page.locator("#transition").select_option(label="تلاشي")
    page.locator("#front").click()
    page.locator("#rotation").fill("20")
    page.locator("#rotation").dispatch_event("change")
    page.locator("#save").click();page.locator("#load").click()
    page.locator("#playAll").click();page.wait_for_timeout(5300)
    page.locator("#export").click()
    page.locator("#status a").wait_for(timeout=30000)
    with page.expect_download(timeout=10000) as d:
        page.locator("#status a").click()
    d.value.save_as(str(out/"cartoon.webm"))
    page.screenshot(path=str(out/"04-result.png"),full_page=False)
    browser.close()
assert not errors, errors
probe=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-of","json",str(out/"cartoon.webm")]))
streams=probe["streams"];v=next(x for x in streams if x["codec_type"]=="video");a=next(x for x in streams if x["codec_type"]=="audio")
assert (v["width"],v["height"])==(720,1280)
frames=json.loads(subprocess.check_output(["ffprobe","-v","error","-select_streams","v:0","-show_frames","-show_entries","frame=best_effort_timestamp_time,pkt_duration_time","-of","json",str(out/"cartoon.webm")]))["frames"]
ts=[float(f["best_effort_timestamp_time"]) for f in frames if "best_effort_timestamp_time" in f]
duration=ts[-1]-ts[0]+1/30
assert abs(duration-5)<0.8,(duration,5)
dec=subprocess.run(["ffmpeg","-v","error","-i",str(out/"cartoon.webm"),"-f","null","-"],capture_output=True,text=True)
assert dec.returncode==0,dec.stderr
warnings=[x for x in dec.stderr.splitlines() if x.strip()]
assert all("Error parsing Opus packet header" in x for x in warnings),warnings
audio_frames=json.loads(subprocess.check_output(["ffprobe","-v","error","-select_streams","a:0","-show_frames","-show_entries","frame=best_effort_timestamp_time,nb_samples","-of","json",str(out/"cartoon.webm")]))["frames"]
audio_ts=[float(x["best_effort_timestamp_time"])+int(x.get("nb_samples",0))/int(a["sample_rate"]) for x in audio_frames if "best_effort_timestamp_time" in x]
assert audio_ts and max(audio_ts)>=duration-0.8,(max(audio_ts,default=0),duration)
pcm=subprocess.check_output(["ffmpeg","-v","error","-i",str(out/"cartoon.webm"),"-map","0:a:0","-ac","1","-ar","48000","-f","s16le","-"])
samples=struct.unpack("<"+"h"*(len(pcm)//2),pcm)
rms=[]
for start in (0.15,1.15):
    part=samples[int(start*48000):int((start+0.65)*48000)]
    level=math.sqrt(sum(x*x for x in part)/max(1,len(part)))
    assert level>100,(start,level)
    rms.append(level)
report={"video":v["codec_name"],"audio":a["codec_name"],"dimensions":[v["width"],v["height"]],"duration_from_timestamps":duration,"expected":5,"browser_errors":errors,"decode_stderr":dec.stderr,"audio_fixture":"two distinct generated tones, not speech","ai_provider":"intercepted fixture, not live","audio_end":max(audio_ts),"known_opus_warning":bool(warnings),"dialogue_window_rms":rms}
(out/"report.json").write_text(json.dumps(report,indent=2));print(json.dumps(report))
