// A tiny PNG writer (greyscale or RGB, uncompressed): enough for the grain texture, and it runs in the browser and in Node.
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (bytes) => { let c = 0xFFFFFFFF; for (const b of bytes) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };

// grey: w * h bytes, top row first (or w * h * 3 bytes of r, g, b with channels = 3)
export function greyPng(w, h, grey, channels = 1) {
  const row = w * channels, raw = new Uint8Array((row + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (row + 1)] = 0; raw.set(grey.subarray(y * row, y * row + row), y * (row + 1) + 1); }
  // zlib stream of "stored" (uncompressed) blocks: noise doesn't compress anyway
  const blocks = [];
  for (let p = 0; p < raw.length || !blocks.length; p += 65535) {
    const part = raw.subarray(p, Math.min(raw.length, p + 65535)), last = p + 65535 >= raw.length;
    const head = new Uint8Array([last ? 1 : 0, part.length & 255, part.length >> 8, ~part.length & 255, (~part.length >> 8) & 255]);
    blocks.push(head, part);
  }
  let a = 1, b = 0; for (const x of raw) { a = (a + x) % 65521; b = (b + a) % 65521; }
  const z = concat([new Uint8Array([0x78, 0x01]), ...blocks, be32((b << 16 | a) >>> 0)]);
  const ihdr = concat([be32(w), be32(h), new Uint8Array([8, channels === 3 ? 2 : 0, 0, 0, 0])]);
  return concat([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', z), chunk('IEND', new Uint8Array(0))]);
}
function chunk(type, data) {
  const t = new TextEncoder().encode(type), body = concat([t, data]);
  return concat([be32(data.length), body, be32(crc32(body))]);
}
function be32(n) { return new Uint8Array([(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]); }
function concat(list) {
  const out = new Uint8Array(list.reduce((s, x) => s + x.length, 0));
  let p = 0; for (const x of list) { out.set(x, p); p += x.length; }
  return out;
}
