// Write a plain one-colour PNG (used as the app icon background and splash screen).
// Usage: node solid-png.cjs <file> <size> <hex colour>
const fs = require("fs");
const zlib = require("zlib");
const [file, size, hex] = [process.argv[2], +process.argv[3], process.argv[4].replace("#", "")];
const rgb = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
const row = Buffer.alloc(1 + size * 3);
for (let x = 0; x < size; x++) rgb.forEach((c, k) => (row[1 + x * 3 + k] = c));
const raw = Buffer.concat(Array(size).fill(row));
const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (b) => {
  let c = 0xffffffff;
  for (const v of b) c = crcTable[(c ^ v) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4);
  c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(size, 0);
ihdr.writeUInt32BE(size, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // colour type: RGB
fs.writeFileSync(file, Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", zlib.deflateSync(raw)),
  chunk("IEND", Buffer.alloc(0)),
]));
