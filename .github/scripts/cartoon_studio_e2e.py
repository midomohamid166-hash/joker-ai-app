import json, pathlib, subprocess, time, wave, io
import numpy as np
from playwright.sync_api import sync_playwright
out=pathlib.Path('cartoon-test-output');out.mkdir(exist_ok=True)
base='http://127.0.0.1:8765'
texts=['مرحبا يا أصدقاء','أنا مستعد للرحلة','انظروا إلى السماء','سوف نكتشف المدينة','هيا نبدأ الآن']
starts=[0.4,2.4,4.4,6.4,8.4]
report={'viewport':[390,844],'voices':[]}
with sync_playwright() as p:
 browser=p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
 page=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1,accept_downloads=True)
 page.goto(base+'/cartoon-studio.html')
 page.locator('#ratio').select_option('720,1280')
 page.locator('#duration').fill('11');page.locator('#duration').dispatch_event('change')
 for i,(text,start) in enumerate(zip(texts,starts)):
  response=page.request.post(base+'/api/cartoon-tts',data={'text':text,'voice':i,'provider':'free'})
  assert response.ok, (i,response.status,response.text()[:200])
  raw=response.body()
  with wave.open(io.BytesIO(raw)) as w:
   rate=w.getframerate();channels=w.getnchannels();width=w.getsampwidth()
   assert width==2
   samples=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(float)/32768
   assert np.max(np.abs(samples))>0.001
   duration=w.getnframes()/rate
  (out/f'voice-{i}.wav').write_bytes(raw)
  report['voices'].append({'voice':i,'duration':duration,'peak':float(np.max(np.abs(samples))),'start':start})
  page.locator('#voice').select_option(str(i))
  page.locator('#lineText').fill(text)
  page.locator('#lineStart').fill(str(start))
  page.locator('#lineDuration').fill('1.9')
  page.locator('#addLine').click()
  page.wait_for_function('(n)=>document.querySelectorAll("#lines .line").length===n',arg=i+1,timeout=45000)
 page.locator('#stage').scroll_into_view_if_needed()
 page.screenshot(path=str(out/'mobile-390x844.png'))
 page.locator('#export').click()
 page.locator('#status a[download]').wait_for(timeout=60000)
 with page.expect_download() as d: page.locator('#status a[download]').click()
 d.value.save_as(str(out/'cartoon-720x1280.webm'))
 browser.close()
video=out/'cartoon-720x1280.webm'
probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(video)]))
v=next(s for s in probe['streams'] if s['codec_type']=='video')
assert (v['width'],v['height'])==(720,1280),v
raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(video),'-map','0:a:0','-ac','1','-ar','16000','-f','f32le','-'])
a=np.frombuffer(raw,dtype='<f4');rate=16000
assert len(a)>9*rate
for item in report['voices']:
 start=item['start'];end=start+min(item['duration'],1.9)
 # Locate audible energy in each scheduled sentence window.
 lo=max(0,int((start-.15)*rate));hi=min(len(a),int((end+.15)*rate))
 seg=a[lo:hi];rms=float(np.sqrt(np.mean(seg**2)))
 assert rms>0.0005,(item,rms)
 item['export_rms']=rms
 item['window_seconds']=[lo/rate,hi/rate]
report['video']={'width':v['width'],'height':v['height'],'audio_seconds':len(a)/rate}
(out/'report.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
