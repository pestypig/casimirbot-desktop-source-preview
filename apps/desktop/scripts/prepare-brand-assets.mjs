import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const desktopRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const repoRoot = path.resolve(desktopRoot, "..", "..");
const source = path.join(repoRoot, "client", "public", "icons", "helix-arrow.svg");
const outputDirectory = path.join(desktopRoot, "dist");
const output = path.join(outputDirectory, "icon.png");
const icoOutput = path.join(outputDirectory, "icon.ico");

const sourceBytes = await readFile(source);
if (
  !sourceBytes.includes(Buffer.from("<svg")) ||
  !sourceBytes.includes(Buffer.from("aria-label")) &&
    !sourceBytes.includes(Buffer.from("viewBox"))
) {
  throw new Error("[desktop-brand] tracked Helix SVG is invalid");
}

await mkdir(outputDirectory, { recursive: true });
await sharp(sourceBytes, { density: 384 })
  .resize(512, 512, { fit: "contain" })
  .png({ compressionLevel: 9, adaptiveFiltering: true })
  .toFile(output);

const image = sharp(output);
const metadata = await image.metadata();
const statistics = await image.stats();
const colorEntropy = statistics.entropy;
const colorRanges = statistics.channels
  .slice(0, 3)
  .map((channel) => channel.max - channel.min);
if (
  metadata.width !== 512 ||
  metadata.height !== 512 ||
  metadata.format !== "png" ||
  !Number.isFinite(colorEntropy) ||
  colorEntropy < 0.5 ||
  colorRanges.some((range) => range < 32)
) {
  throw new Error("[desktop-brand] generated icon failed dimension or color validation");
}

// Build the Windows icon directly. Passing a PNG to electron-builder invokes
// its separate icon converter, which can fail after the unpacked EXE is staged.
const sizes = [16, 32, 48, 64, 128, 256];
const frames = await Promise.all(sizes.map((size) => sharp(sourceBytes, { density: 384 })
  .resize(size, size, { fit: "contain" })
  .png({ compressionLevel: 9, adaptiveFiltering: true })
  .toBuffer()));
const directory = Buffer.alloc(6 + sizes.length * 16);
directory.writeUInt16LE(1, 2); // ICO image type
directory.writeUInt16LE(sizes.length, 4);
let offset = directory.length;
for (const [index, size] of sizes.entries()) {
  const frame = frames[index];
  const entry = 6 + index * 16;
  directory.writeUInt8(size === 256 ? 0 : size, entry);
  directory.writeUInt8(size === 256 ? 0 : size, entry + 1);
  directory.writeUInt16LE(1, entry + 4); // one color plane
  directory.writeUInt16LE(32, entry + 6); // 32-bit color
  directory.writeUInt32LE(frame.length, entry + 8);
  directory.writeUInt32LE(offset, entry + 12);
  offset += frame.length;
}
await writeFile(icoOutput, Buffer.concat([directory, ...frames]));

console.log(
  `[desktop-brand] PASS source=client/public/icons/helix-arrow.svg output=dist/icon.png+icon.ico size=512x512 ico_frames=${sizes.length} entropy=${colorEntropy.toFixed(3)}`,
);
