import io, json, math, struct, wave
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path("voice-test-output")
out.mkdir(exist_ok=True)
def wav(freq):
    b=io.BytesIO()
    with wave.open(b,"wb") as w:
        w.setparams((1,2,22050,0,"NONE","not compressed"))
        w.writeframes(b"".join(struct.pack("<h",int(9000*math.sin(2*math.pi*freq*i/22050))) for i in range(22050)))
    return b.getvalue()
def upload(page, freq):
    page.locator("#characterAudio").set_input_files({"name":"voice.wav","mimeType":"audio/wav","buffer":wav(freq)})
def saved(page):
    return page.evaluate("JSON.parse(localStorage.getItem('joker-cartoon-auto'))")
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    page=browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.goto("http://127.0.0.1:8000/cartoon-studio.html",wait_until="networkidle")
    assert page.locator("#characterVoiceMode").input_value()=="ai"
    upload(page,440)
    assert not page.locator("#voiceConsent").is_checked()
    assert not saved(page)["library"][0].get("voiceRecording")
    page.locator("#voiceConsent").check()
    upload(page,440)
    page.wait_for_function("!!JSON.parse(localStorage.getItem('joker-cartoon-auto')).library[0].voiceRecording")
    first=saved(page)["library"][0]["voiceRecording"]
    assert first.startswith("data:audio/wav")
    page.locator("#save").click()
    assert page.evaluate("JSON.parse(localStorage.getItem('joker-cartoon')).library[0].voiceRecording")==first
    page.locator("#characterVoiceMode").select_option("recording")
    page.locator("#lineText").fill("مرحبا")
    page.locator("#addLine").click()
    try:
        page.wait_for_function("JSON.parse(localStorage.getItem('joker-cartoon-auto')).scenes[0].lines.length===1",timeout=5000)
    except Exception:
        print("DEBUG",page.locator("#status").inner_text(),page.evaluate("JSON.stringify({state:state(),voice:document.querySelector('#characterVoiceMode').value,start:document.querySelector('#lineStart').value,duration:document.querySelector('#lineDuration').value})")[:4000],errors,flush=True)
        page.screenshot(path=str(out/"mobile-failure.png"),full_page=True)
        raise
    assert saved(page)["scenes"][0]["lines"][0]["audio"]==first
    page.locator("#characterVoiceMode").scroll_into_view_if_needed()
    page.screenshot(path=str(out/"mobile-voice.png"))
    upload(page,660)
    page.wait_for_function("(old)=>JSON.parse(localStorage.getItem('joker-cartoon-auto')).library[0].voiceRecording!==old",arg=first)
    second=saved(page)["library"][0]["voiceRecording"]
    assert second!=first and saved(page)["scenes"][0]["lines"][0]["audio"]==second
    page.locator("#deleteRecord").click()
    page.wait_for_function("!JSON.parse(localStorage.getItem('joker-cartoon-auto')).library[0].voiceRecording")
    data=saved(page)
    assert data["library"][0]["voiceMode"]=="ai" and not data["library"][0]["voiceConsent"]
    assert not data["scenes"][0]["lines"][0].get("audio")
    page.locator("#save").click()
    page.reload(wait_until="networkidle")
    assert page.locator("#characterVoiceMode").input_value()=="ai"
    assert not saved(page)["library"][0].get("voiceRecording")
    page.locator("#characterVoiceMode").scroll_into_view_if_needed()
    page.screenshot(path=str(out/"mobile-after-delete.png"))
    assert not errors, errors
    (out/"results.json").write_text(json.dumps({"consent_required":True,"project_save":True,"replacement":True,"delete":True,"reload":True,"mobile_viewport":"390x844","page_errors":errors},indent=2))
    browser.close()
