/**
 * Generates BookNfix brand images (pure Node, no dependencies):
 *  - icon.png                     (1024x1024, app icon, full design)
 *  - android-icon-foreground.png  (1024x1024, glyph on transparent)
 *  - android-icon-background.png  (1024x1024, solid navy)
 *  - splash-icon.png              (1024x1024, white glyph on transparent)
 *  - favicon.png                  (icon copy for web)
 *
 * Design: navy bg, blue rounded plate, white wrench glyph, orange spark.
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const SIZE = 1024;

// ---------- tiny PNG encoder ----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crc]);
}
function encodePNG(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    for (let x = 0; x < stride; x++) {
      raw[y * (stride + 1) + 1 + x] = rgba[y * stride + x];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const hex = (h) => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
];
function mix(c1, c2, t) {
  return [
    Math.round(c1[0] + (c2[0] - c1[0]) * t),
    Math.round(c1[1] + (c2[1] - c1[1]) * t),
    Math.round(c1[2] + (c2[2] - c1[2]) * t),
  ];
}
function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const l2 = dx * dx + dy * dy || 1;
  let t = ((px - x1) * dx + (py - y1) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

// ---------- palette ----------
const NAVY = hex('#0b1220');
const NAVY_EDGE = hex('#16223a');
const BLUE = hex('#2563eb');
const BLUE_DARK = hex('#1d4ed8');
const WHITE = [255, 255, 255];
const ORANGE = hex('#f97316');
const ORANGE_DARK = hex('#c2410c');

/** Full app icon: deep-blue gradient bg + orange rounded tile + white wrench */
function renderIcon() {
  const px = Buffer.alloc(SIZE * SIZE * 4);
  const cx = SIZE / 2;
  const rTile = 200;
  const tileHalf = 360;
  const x1 = cx - tileHalf;
  const x2 = cx + tileHalf;

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = (y * SIZE + x) * 4;

      // full-bleed deep-blue diagonal gradient
      let c = mix(hex('#071033'), BLUE_DARK, (x + y) / (2 * SIZE));
      // subtle glow behind the tile
      const dGlow = Math.hypot(x - cx, y - cx) / SIZE;
      c = mix(c, BLUE_DARK, Math.max(0, 0.5 - dGlow));

      // orange rounded tile with soft edge highlight
      const qx = Math.abs(x - cx) - (tileHalf - rTile);
      const qy = Math.abs(y - cx) - (tileHalf - rTile);
      const dPlate =
        Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) +
        Math.min(Math.max(qx, qy), 0) - rTile;
      if (dPlate <= 0) {
        const t = ((x - x1) / (x2 - x1) + (y - x1) / (x2 - x1)) / 2;
        c = mix(hex('#fb923c'), ORANGE_DARK, t);            // orange gradient
        const edge = Math.min(1, -dPlate / 3);
        if (edge > 0.85) c = mix(c, WHITE, (edge - 0.85) * 1.2);   // rim light

        // white wrench glyph
        const gx = x - cx, gy = y - cx;
        const dRing = Math.abs(Math.hypot(gx + 125, gy + 125) - 100) - 40;
        const dHandle = distToSegment(gx, gy, -55, -55, 160, 160) - 38;
        if (Math.min(dRing, dHandle) <= 0) c = WHITE;

        // small blue spark dot bottom-right of glyph
        const dDot = Math.hypot(gx - 185, gy - 185) - 34;
        if (dDot <= 0) c = hex('#93c5fd');
      }
      px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
    }
  }
  return px;
}

/** Glyph only on transparency (adaptive foreground / splash) */
function renderGlyph(color, scale) {
  const px = Buffer.alloc(SIZE * SIZE * 4);
  const cx = SIZE / 2;
  const s = scale;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = (y * SIZE + x) * 4;
      const gx = (x - cx) / s, gy = (y - cx) / s;
      const dRing = Math.abs(Math.hypot(gx + 150, gy + 150) - 120) - 48;
      const dHandle = distToSegment(gx, gy, -70, -70, 195, 195) - 46;
      const d = Math.min(dRing, dHandle);
      if (d <= 0) {
        const alpha = Math.min(255, Math.round(255 * Math.min(1, -d / 1.5 + 0.25)));
        px[i] = color[0]; px[i + 1] = color[1]; px[i + 2] = color[2];
        px[i + 3] = Math.max(px[i + 3], alpha);
      }
    }
  }
  return px;
}

function renderSolid(colorHex) {
  const c = hex(colorHex);
  const px = Buffer.alloc(SIZE * SIZE * 4);
  for (let i = 0; i < SIZE * SIZE; i++) {
    px[i * 4] = c[0]; px[i * 4 + 1] = c[1]; px[i * 4 + 2] = c[2]; px[i * 4 + 3] = 255;
  }
  return px;
}

// ---------- write files ----------
const outDir = path.join(__dirname, '..', 'assets', 'images');
fs.mkdirSync(outDir, { recursive: true });

const files = {
  'icon.png': encodePNG(SIZE, SIZE, renderIcon()),
  'android-icon-foreground.png': encodePNG(SIZE, SIZE, renderGlyph(WHITE, 0.62)),
  'android-icon-background.png': encodePNG(SIZE, SIZE, renderSolid('#0b1220')),
  'splash-icon.png': encodePNG(SIZE, SIZE, renderGlyph(WHITE, 0.45)),
  'favicon.png': encodePNG(SIZE, SIZE, renderIcon()),
};

for (const [name, buf] of Object.entries(files)) {
  fs.writeFileSync(path.join(outDir, name), buf);
  console.log(`wrote ${name} (${(buf.length / 1024).toFixed(0)} KB)`);
}
console.log('Done.');
