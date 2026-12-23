// Minimal ZIP reader: central directory + "stored" and "deflate" entries.
// Uses the browser's own DecompressionStream, so there are no dependencies.
const MAX_ENTRY = 600 * 1024 * 1024;

const view = async (blob, start, end) =>
  new DataView(await blob.slice(start, end).arrayBuffer());

export async function listEntries(blob) {
  const tailStart = Math.max(0, blob.size - 65_557);
  const tail = await view(blob, tailStart, blob.size);
  let eocd = -1;
  for (let i = tail.byteLength - 22; i >= 0; i--) {
    if (tail.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('bad_zip');

  const count = tail.getUint16(eocd + 10, true);
  const size = tail.getUint32(eocd + 12, true);
  const offset = tail.getUint32(eocd + 16, true);
  if (offset === 0xffffffff || offset + size > blob.size) throw new Error('bad_zip');

  const dir = await view(blob, offset, offset + size);
  const decoder = new TextDecoder();
  const entries = [];
  let p = 0;
  for (let i = 0; i < count; i++) {
    if (p + 46 > dir.byteLength || dir.getUint32(p, true) !== 0x02014b50) throw new Error('bad_zip');
    const nameLen = dir.getUint16(p + 28, true);
    entries.push({
      name: decoder.decode(new Uint8Array(dir.buffer, p + 46, nameLen)),
      method: dir.getUint16(p + 10, true),
      compressed: dir.getUint32(p + 20, true),
      size: dir.getUint32(p + 24, true),
      header: dir.getUint32(p + 42, true),
    });
    p += 46 + nameLen + dir.getUint16(p + 30, true) + dir.getUint16(p + 32, true);
  }
  return entries;
}

export async function readText(blob, entry) {
  if (entry.size > MAX_ENTRY) throw new Error('too_big');
  const local = await view(blob, entry.header, entry.header + 30);
  if (local.getUint32(0, true) !== 0x04034b50) throw new Error('bad_zip');
  const start = entry.header + 30 + local.getUint16(26, true) + local.getUint16(28, true);
  const data = blob.slice(start, start + entry.compressed);
  if (entry.method === 0) return data.text();
  if (entry.method !== 8) throw new Error('bad_zip');
  return new Response(data.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
}
