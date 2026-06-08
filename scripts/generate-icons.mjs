import { mkdir, writeFile } from "node:fs/promises";
import { deflateSync } from "node:zlib";

const sizes = [16, 32, 48, 128];
const outputDir = new URL("../icons/", import.meta.url);

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuffer = Buffer.from(type);
  const length = Buffer.alloc(4);
  const checksum = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  checksum.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, checksum]);
}

function writePixel(buffer, width, x, y, rgba) {
  const offset = y * (width * 4 + 1) + 1 + x * 4;
  buffer[offset] = rgba[0];
  buffer[offset + 1] = rgba[1];
  buffer[offset + 2] = rgba[2];
  buffer[offset + 3] = rgba[3];
}

function inRoundedRect(x, y, size, radius) {
  const right = size - 1 - x;
  const bottom = size - 1 - y;
  const cornerX = x < radius ? radius : right < radius ? size - 1 - radius : x;
  const cornerY =
    y < radius ? radius : bottom < radius ? size - 1 - radius : y;
  return Math.hypot(x - cornerX, y - cornerY) <= radius;
}

function drawIcon(size) {
  const rowSize = size * 4 + 1;
  const raw = Buffer.alloc(rowSize * size);
  const center = (size - 1) / 2;
  const bg = [47, 111, 115, 255];
  const paper = [255, 254, 250, 255];
  const orange = [228, 93, 54, 255];
  const ink = [29, 35, 42, 255];

  for (let y = 0; y < size; y += 1) {
    raw[y * rowSize] = 0;
    for (let x = 0; x < size; x += 1) {
      const dx = x - center;
      const dy = y - center;
      const distance = Math.hypot(dx, dy);
      let color = [0, 0, 0, 0];

      if (inRoundedRect(x, y, size, size * 0.18)) {
        color = bg;
      }
      if (distance <= size * 0.3) {
        color = paper;
      }
      if (distance > size * 0.16 && distance <= size * 0.22) {
        color = orange;
      }
      if (
        Math.abs(dx) < size * 0.035 ||
        Math.abs(dy) < size * 0.035 ||
        distance <= size * 0.055
      ) {
        if (distance <= size * 0.42) {
          color = ink;
        }
      }

      writePixel(raw, size, x, y, color);
    }
  }

  const signature = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a
  ]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;

  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0))
  ]);
}

await mkdir(outputDir, { recursive: true });
await Promise.all(
  sizes.map((size) =>
    writeFile(new URL(`icon-${size}.png`, outputDir), drawIcon(size))
  )
);
