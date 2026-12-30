import asyncio, pathlib, zipfile, tempfile
from playwright.async_api import async_playwright

async def main():
    root=pathlib.Path('tests/game-playtest')
    out=pathlib.Path('game-evidence'); out.mkdir(exist_ok=True)
    html=(root/'runner.html').read_bytes()
    (out/'game.html').write_bytes(html)
    with zipfile.ZipFile(out/'game.zip','w',zipfile.ZIP_DEFLATED) as z:
        z.writestr('index.html',html)
    with zipfile.ZipFile(out/'game.zip') as z:
        z.extractall(out/'extracted')
    async with async_playwright() as p:
        browser=await p.chromium.launch()
        for mode in ['desktop','mobile']:
            ctx=await browser.new_context(viewport={'width':390 if mode=='mobile' else 1100,'height':844},has_touch=mode=='mobile',is_mobile=mode=='mobile')
            page=await ctx.new_page()
            errors=[]
            page.on('pageerror',lambda e: errors.append(str(e)))
            page.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
            # Serve the exported HTML as a standalone document, outside Joker.
            await page.goto((out/'game.html').resolve().as_uri())
            await page.locator('#start').click()
            async def until(axis, value, key):
                await page.keyboard.down(key)
                try:
                    await page.wait_for_function("([axis,v]) => Math.abs(Number(document.querySelector('#board').dataset[axis])-v)<5",arg=[axis,value],timeout=12000)
                finally:
                    await page.keyboard.up(key)
            if mode=='desktop':
                await until('x',70,'ArrowLeft')
                await until('y',300,'ArrowUp')
                assert '1/3' in await page.locator('#status').inner_text()
                await page.locator('#save').click()
                await page.reload()
                await page.locator('#resume').click()
                assert '1/3' in await page.locator('#status').inner_text()
                await until('x',290,'ArrowRight')
                await until('y',210,'ArrowUp')
                await until('x',90,'ArrowLeft')
                await until('y',95,'ArrowUp')
            else:
                box=await page.locator('#board').bounding_box()
                cdp=await ctx.new_cdp_session(page)
                async def touch(x,y):
                    point={'x':box['x']+x*box['width']/360,'y':box['y']+y*box['height']/420}
                    await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[point]})
                    try:
                        await page.wait_for_function("([x,y])=>{const b=document.querySelector('#board');return Math.abs(+b.dataset.x-x)<7&&Math.abs(+b.dataset.y-y)<7}",arg=[x,y],timeout=12000)
                    finally:
                        await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
                await touch(70,300)
                assert '1/3' in await page.locator('#status').inner_text()
                await page.locator('#save').tap()
                await page.reload()
                await page.locator('#resume').tap()
                assert '1/3' in await page.locator('#status').inner_text()
                await touch(290,210)
                await touch(90,95)
            assert 'فوز' in await page.locator('#status').inner_text(), await page.locator('#status').inner_text()
            await page.screenshot(path=str(out/(mode+'-win.png')))
            await page.locator('#restart').click()
            if mode=='desktop':
                await page.keyboard.down('ArrowUp'); await page.wait_for_timeout(1800); await page.keyboard.up('ArrowUp')
            else:
                await touch(180,155)
            assert 'خسارة' in await page.locator('#status').inner_text()
            await page.screenshot(path=str(out/(mode+'-loss.png')))
            await page.goto((out/'extracted/index.html').resolve().as_uri())
            await page.locator('#start').click()
            assert 'العب' in await page.locator('#status').inner_text()
            assert not errors,errors
            print(mode,'PASS: win, loss, save/reload, standalone HTML and ZIP, no console/page errors')
            await ctx.close()
        await browser.close()
asyncio.run(main())
