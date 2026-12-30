import asyncio, pathlib
from playwright.async_api import async_playwright

async def main():
 out=pathlib.Path('evidence'); out.mkdir(exist_ok=True)
 async with async_playwright() as pw:
  browser=await pw.chromium.launch()
  for mobile in [False,True]:
   ctx=await browser.new_context(viewport={'width':390 if mobile else 1100,'height':844},has_touch=mobile,is_mobile=mobile)
   page=await ctx.new_page(); errors=[]
   page.on('pageerror',lambda e: errors.append(str(e)))
   page.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
   await page.goto(pathlib.Path('tests/action-platformer/index.html').resolve().as_uri())
   await page.locator('#go').click()
   await page.screenshot(path=str(out/('mobile-start.png' if mobile else 'desktop-start.png')))
   cdp=await ctx.new_cdp_session(page) if mobile else None
   async def key(k,down):
    if not mobile:
     if down: await page.keyboard.down(k)
     else: await page.keyboard.up(k)
    else:
     # Multi-touch using CDP: retain all active contacts.
     button={'d':'right','a':'left','w':'jump','j':'attack','k':'dash'}[k]
     loc=page.locator('[data-key="'+button+'"]'); await loc.scroll_into_view_if_needed(); box=await loc.bounding_box()
     if down: contacts[k]={'x':box['x']+box['width']/2,'y':box['y']+box['height']/2,'id':{'d':1,'a':2,'w':3,'j':4,'k':5}[k]}
     else: contacts.pop(k,None)
     if down:
      await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':list(contacts.values())})
     else:
      await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
      if contacts: await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':list(contacts.values())})
   contacts={}
   async def tap(k):
    await key(k,True); await page.wait_for_timeout(80); await key(k,False)
   async def status(): return await page.evaluate('gameStatus()')
   async def wait(pred,timeout=15000):
    await page.wait_for_function(pred,timeout=timeout)
   await tap('w'); await tap('w'); await tap('j'); await tap('k')
   st=await status(); assert 'jump' in st['events'] and 'hit' not in st['events'] and 'dash' in st['events'],st
   await key('d',True)
   # Jump before gaps, double jump while airborne.
   for x in [390,620,1070,1300]:
    try: await wait('gameStatus().x >= '+str(x))
    except Exception:
     print('MOVEMENT FAILURE',mobile,x,await status(),flush=True); raise
    await tap('w'); await page.wait_for_timeout(220); await tap('w')
   try:
    await wait("gameStatus().mode === 'won'",20000)
   except Exception:
    print('FAIL STATE',mobile,await status(),flush=True)
    await page.screenshot(path=str(out/'failure.png'))
    raise
   await key('d',False)
   await page.screenshot(path=str(out/('mobile-win.png' if mobile else 'desktop-win.png')))
   assert not errors,errors
   await page.locator('#go').click()
   # Stand still at a gap and fall.
   for attempt in range(6):
    if (await status())['mode']=='lost': break
    await key('d',True); await wait('gameStatus().x >= 450'); await key('d',False)
    await page.wait_for_timeout(2200)
   await wait("gameStatus().mode === 'lost'",15000)
   await page.screenshot(path=str(out/('mobile-loss.png' if mobile else 'desktop-loss.png')))
   assert not errors,errors
   print('PASS', 'mobile' if mobile else 'desktop',await status())
   await ctx.close()
  await browser.close()
asyncio.run(main())
