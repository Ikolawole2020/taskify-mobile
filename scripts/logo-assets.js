/**
 * Converts ../..//logo.jpeg into all BookNfix brand assets:
 *  - icon.png / favicon.png        (1024x1024, cover-cropped)
 *  - android-icon-foreground.png   (logo centered on transparent, safe-zone scaled)
 *  - android-icon-background.png   (solid color sampled from the logo)
 *  - splash-icon.png               (logo contained on transparent)
 */
const fs = require('fs');
const path = require('path');
const Jimp = require('jimp');

const SRC = path.join(__dirname, '..', '..', 'BookNfixlogo.jpeg');
const OUT = path.join(__dirname, '..', 'assets', 'images');
const SIZE = 1024;

(async () => {
  const logo = await Jimp.read(SRC);
  console.log(`source: ${logo.bitmap.width}x${logo.bitmap.height}`);

  // --- sample background colour from the top-left corner ---
  const c = Jimp.intToRGBA(logo.getPixelColor(8, 8));
  const bgHex = '#' + [c.r, c.g, c.b].map((v) => v.toString(16).padStart(2, '0')).join('');
  console.log('sampled bg:', bgHex);

  // --- helper: square cover-crop to SIZE x SIZE ---
  async function cover() {
    const img = logo.clone().cover(SIZE, SIZE);
    return img;
  }

  // --- helper: contain logo on transparent canvas at given fill ratio ---
  async function contained(ratio) {
    const canvas = new Jimp(SIZE, SIZE, 0x00000000);
    const target = Math.round(SIZE * ratio);
    const copy = logo.clone();
    if (copy.bitmap.width >= copy.bitmap.height) {
      copy.resize(target, Jimp.AUTO);
    } else {
      copy.resize(Jimp.AUTO, target);
    }
    canvas.composite(copy, Math.round((SIZE - copy.bitmap.width) / 2), Math.round((SIZE - copy.bitmap.height) / 2));
    return canvas;
  }

  // solid background for adaptive icon layer
  const bg = await new Jimp(SIZE, SIZE, bgHex);

  const icon = await cover();                                   // full-bleed
  const foreground = await contained(0.62);                     // adaptive front
  const splash = await contained(0.45);                         // splash

  fs.writeFileSync(path.join(OUT, 'icon.png'), await icon.getBufferAsync(Jimp.MIME_PNG));
  fs.writeFileSync(path.join(OUT, 'favicon.png'), await icon.getBufferAsync(Jimp.MIME_PNG));
  fs.writeFileSync(path.join(OUT, 'android-icon-foreground.png'), await foreground.getBufferAsync(Jimp.MIME_PNG));
  fs.writeFileSync(path.join(OUT, 'android-icon-background.png'), await bg.getBufferAsync(Jimp.MIME_PNG));
  fs.writeFileSync(path.join(OUT, 'splash-icon.png'), await splash.getBufferAsync(Jimp.MIME_PNG));

  for (const f of ['icon.png', 'favicon.png', 'android-icon-foreground.png', 'android-icon-background.png', 'splash-icon.png']) {
    console.log('wrote', f);
  }
  console.log('Done.');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
