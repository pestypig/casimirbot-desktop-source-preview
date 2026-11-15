import { readFile } from "node:fs/promises";
/** Bounded postcondition check before an output enters the project manifest. */
export async function validateMusicWav(file: string, requireUnclipped: boolean) {
  const bytes = await readFile(file);
  if (bytes.length > 16*1024*1024 || bytes.toString("ascii", 0, 4) !== "RIFF" ||
      bytes.toString("ascii", 8, 12) !== "WAVE") throw Error("invalid_audio");
  let format = 0, channels = 0, rate = 0, bits = 0;
  let data: Buffer = Buffer.alloc(0);
  for (let offset = 12; offset+8 <= bytes.length;) {
    const name = bytes.toString("ascii", offset, offset+4), n = bytes.readUInt32LE(offset+4);
    const start = offset+8;
    if (n > bytes.length-start) throw Error("invalid_audio");
    if (name === "fmt " && n >= 16) {
      format = bytes.readUInt16LE(start); channels = bytes.readUInt16LE(start+2);
      rate = bytes.readUInt32LE(start+4); bits = bytes.readUInt16LE(start+14);
      if (format === 65534 && n >= 40) format = bytes.readUInt16LE(start+24);
    }
    if (name === "data") data = bytes.subarray(start, start+n);
    offset = start+n+(n%2);
  }
  const width = bits/8, seconds = data.length/(width*channels*rate);
  if (rate !== 48000 || channels !== 2 || ![16, 24, 32].includes(bits) ||
      ![1, 3].includes(format) || format === 3 && bits !== 32 ||
      !Number.isFinite(seconds) || seconds < 1 || seconds > 30.01 || data.length%(width*2))
    throw Error("invalid_audio");
  let peak = 0;
  for (let offset = 0; offset < data.length; offset += width) {
    const value = format === 3 ? data.readFloatLE(offset) : data.readIntLE(offset, width)/2**(bits-1);
    if (!Number.isFinite(value)) throw Error("invalid_audio");
    peak = Math.max(peak, Math.abs(value));
  }
  if (requireUnclipped && (peak <= 1e-8 || peak >= .9999)) throw Error("invalid_audio");
  return { seconds, peak };
}
