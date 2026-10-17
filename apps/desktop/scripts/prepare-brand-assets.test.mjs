import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import sharp from 'sharp';

const desktopRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('the packaged Windows icon contains valid PNG frames at all required sizes', async () => {
  execFileSync(process.execPath, [path.join(desktopRoot, 'scripts', 'prepare-brand-assets.mjs')], {
    cwd: desktopRoot,
    windowsHide: true,
    stdio: 'pipe',
  });
  const icon = readFileSync(path.join(desktopRoot, 'dist', 'icon.ico'));
  assert.equal(icon.readUInt16LE(0), 0);
  assert.equal(icon.readUInt16LE(2), 1);
  assert.equal(icon.readUInt16LE(4), 6);
  const sizes = [16, 32, 48, 64, 128, 256];
  const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  for (const [index, size] of sizes.entries()) {
    const entry = 6 + index * 16;
    assert.equal(icon.readUInt8(entry), size === 256 ? 0 : size);
    assert.equal(icon.readUInt8(entry + 1), size === 256 ? 0 : size);
    assert.equal(icon.readUInt16LE(entry + 4), 1);
    assert.equal(icon.readUInt16LE(entry + 6), 32);
    const length = icon.readUInt32LE(entry + 8);
    const offset = icon.readUInt32LE(entry + 12);
    assert.ok(length > pngSignature.length && offset >= 6 + sizes.length * 16);
    assert.ok(offset + length <= icon.length);
    const frame = icon.subarray(offset, offset + length);
    assert.ok(frame.subarray(0, 8).equals(pngSignature));
    const metadata = await sharp(frame).metadata();
    assert.equal(metadata.width, size);
    assert.equal(metadata.height, size);
    assert.equal(metadata.format, 'png');
  }
});
