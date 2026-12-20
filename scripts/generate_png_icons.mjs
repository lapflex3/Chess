import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

function createCRC32Table() {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
}

const crcTable = createCRC32Table();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const len = data.length;
  const chunk = Buffer.alloc(8 + len + 4);
  chunk.writeUInt32BE(len, 0);
  typeBuf.copy(chunk, 4);
  data.copy(chunk, 8);
  const crcTarget = Buffer.concat([typeBuf, data]);
  const c = crc32(crcTarget);
  chunk.writeUInt32BE(c, 8 + len);
  return chunk;
}

function createPNG(width, height, pixelFn) {
  const header = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // 8-bit
  ihdrData[9] = 6; // RGBA
  ihdrData[10] = 0;
  ihdrData[11] = 0;
  ihdrData[12] = 0;
  const ihdrChunk = makeChunk('IHDR', ihdrData);

  const rawScanlines = Buffer.alloc(height * (1 + width * 4));
  let offset = 0;
  for (let y = 0; y < height; y++) {
    rawScanlines[offset++] = 0; // Filter None
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = pixelFn(x, y, width, height);
      rawScanlines[offset++] = r;
      rawScanlines[offset++] = g;
      rawScanlines[offset++] = b;
      rawScanlines[offset++] = a;
    }
  }

  const compressed = zlib.deflateSync(rawScanlines, { level: 9 });
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([header, ihdrChunk, idatChunk, iendChunk]);
}

function drawIcon(x, y, w, h, isMaskable = false) {
  // Normalize to -1..1 coordinates
  const nx = (x / w) * 2 - 1;
  const ny = (y / h) * 2 - 1;
  const dist = Math.hypot(nx, ny);

  // Background: Deep dark gothic sanctum gradient
  const bgGrad = Math.min(1, Math.hypot(nx * 0.9, (ny - 0.1) * 0.9));
  let r = Math.round(18 * (1 - bgGrad) + 8 * bgGrad);
  let g = Math.round(28 * (1 - bgGrad) + 10 * bgGrad);
  let b = Math.round(48 * (1 - bgGrad) + 15 * bgGrad);
  let a = 255;

  if (!isMaskable) {
    // Rounded corners for non-maskable
    const cornerR = 0.22;
    const ax = Math.abs(nx);
    const ay = Math.abs(ny);
    if (ax > 1 - cornerR && ay > 1 - cornerR) {
      const cDist = Math.hypot(ax - (1 - cornerR), ay - (1 - cornerR));
      if (cDist > cornerR) return [0, 0, 0, 0];
    }
  }

  // Gold border frame
  const borderDist = Math.max(Math.abs(nx), Math.abs(ny));
  if (borderDist > 0.90 && borderDist < 0.95) {
    r = 212; g = 175; b = 55;
  }

  // Arcane glowing circle
  const ringDist = Math.abs(dist - 0.58);
  if (ringDist < 0.02) {
    r = 78; g = 168; b = 222;
  } else if (ringDist < 0.06) {
    const blend = 1 - ringDist / 0.06;
    r = Math.min(255, Math.round(r + 60 * blend));
    g = Math.min(255, Math.round(g + 130 * blend));
    b = Math.min(255, Math.round(b + 190 * blend));
  }

  // Chess King Cross
  if (Math.abs(nx) < 0.045 && ny > -0.68 && ny < -0.42) {
    r = 245; g = 215; b = 110;
  }
  if (Math.abs(nx) < 0.13 && ny > -0.60 && ny < -0.52) {
    r = 245; g = 215; b = 110;
  }

  // Chess King Crown
  if (ny > -0.42 && ny < -0.18) {
    const crownW = 0.24 + (ny - (-0.42)) * 0.18;
    if (Math.abs(nx) < crownW) {
      // Crown spikes
      const spike = Math.abs(Math.sin(nx * 14)) * 0.08;
      if (ny > -0.42 + spike) {
        r = 212; g = 175; b = 55;
        // Inner blue gem
        if (Math.hypot(nx, ny + 0.30) < 0.045) {
          r = 78; g = 168; b = 222;
        }
      }
    }
  }

  // Chess Piece Body
  if (ny >= -0.18 && ny < 0.40) {
    const bodyW = 0.15 + (ny - (-0.18)) * 0.16;
    if (Math.abs(nx) < bodyW) {
      const flute = Math.cos(nx * 30);
      r = Math.round(200 + flute * 35);
      g = Math.round(165 + flute * 30);
      b = Math.round(50 + flute * 15);
    }
  }

  // Pedestal Base
  if (ny >= 0.40 && ny < 0.65) {
    const baseW = 0.28 + (ny - 0.40) * 0.42;
    if (Math.abs(nx) < baseW) {
      r = 212; g = 175; b = 55;
      if (ny > 0.60) {
        r = 160; g = 130; b = 40;
      }
    }
  }

  return [r, g, b, a];
}

const outDir = path.resolve('public');
fs.writeFileSync(path.join(outDir, 'pwa-192x192.png'), createPNG(192, 192, (x, y, w, h) => drawIcon(x, y, w, h, false)));
fs.writeFileSync(path.join(outDir, 'pwa-512x512.png'), createPNG(512, 512, (x, y, w, h) => drawIcon(x, y, w, h, false)));
fs.writeFileSync(path.join(outDir, 'pwa-maskable-512x512.png'), createPNG(512, 512, (x, y, w, h) => drawIcon(x, y, w, h, true)));
fs.writeFileSync(path.join(outDir, 'apple-touch-icon.png'), createPNG(180, 180, (x, y, w, h) => drawIcon(x, y, w, h, false)));

console.log('Successfully generated all PWA PNG icon assets in /public');
