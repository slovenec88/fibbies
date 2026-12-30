// Capture the live preview, including its real chest renderer. Run after build.cjs.
const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const sharp = require('sharp');

(async () => {
  const b = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH, args:['--disable-gpu','--no-sandbox'] });
  const dir = '../Fibbies-Soft-Landing';
  try {
    const p = await b.newPage({ viewport:{width:1160,height:910}, colorScheme:'light' });
    p.setDefaultTimeout(7500);
    await p.clock.install({ time:new Date('2026-12-30T12:00:00') });
    await p.goto(pathToFileURL(dir + '.html').href);
    const frame = p.frameLocator('iframe');
    const app = selector => frame.locator(selector).first();
    await app('#prize .bank-count').waitFor();
    await app('body').evaluate(() => document.fonts.ready);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({path:dir + '.png'});

    await p.emulateMedia({ colorScheme:'dark' });
    // The animation clip shows only the in-app surface.
    await p.addStyleTag({ content:'iframe{border-radius:0;box-shadow:none}' });
    const clip = await p.locator('iframe').boundingBox();
    const capture = () => p.screenshot({clip});
    await app('#prize').click();
    await app('.vault-item').click();
    const lid = app('#bank-player .rw-chest');
    await lid.click();
    await lid.click();
    await p.mouse.move(10,10);
    await p.clock.pauseAt(new Date('2026-12-30T12:01:00'));
    const images = [await capture()];
    // Seek the Web Animation and canvas together on the same 40ms clock.
    await lid.evaluate(button => button.click());
    for (let time = 0; time <= 1000; time += 40) {
      if (time) await p.clock.runFor(40);
      await app('.calm-catch').evaluate((node, t) => {
        for (const a of node.getAnimations({subtree:true})) { a.pause(); a.currentTime = t; }
      }, time);
      images.push(await capture());
    }
    const pixels = await Promise.all(images.map(image => sharp(image).ensureAlpha().raw().toBuffer()));
    const raw = { width:clip.width, height:clip.height * pixels.length, channels:4, pageHeight:clip.height };
    const delay = images.map((_,i) => i === 0 ? 500 : i === images.length - 1 ? 1350 : 40);
    await sharp(Buffer.concat(pixels),{raw}).gif({delay, loop:0, effort:6}).toFile(dir + '.gif');
    console.log('Captured desktop preview and chest opening');
  } finally { await b.close(); }
})();
