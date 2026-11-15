import { createHash } from "node:crypto";
import { readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";

export const rendererBuildReceiptName = "renderer-build-complete.json";
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

const requiredAssetPaths = (html) => [...html.matchAll(/(?:src|href)="(\/assets\/[^"?#]+)"/gu)]
  .map((match) => match[1].slice(1));

export async function assertRendererBuildComplete(root) {
  const receipt = JSON.parse(await readFile(path.join(root, rendererBuildReceiptName), "utf8"));
  const html = await readFile(path.join(root, "index.html"));
  const assets = requiredAssetPaths(html.toString("utf8"));
  if (receipt.schema !== "casimir_renderer_build_complete/1" ||
      receipt.indexSha256 !== sha256(html) || assets.length === 0 ||
      JSON.stringify(receipt.assets) !== JSON.stringify(assets)) {
    throw new Error("Desktop renderer completion receipt is missing or stale");
  }
  for (const asset of assets) {
    const resolved = path.resolve(root, asset);
    if (!resolved.startsWith(`${path.resolve(root)}${path.sep}`) ||
        !(await stat(resolved)).isFile()) {
      throw new Error(`Desktop renderer entry asset is unavailable: ${asset}`);
    }
  }
  return receipt;
}

export async function writeRendererBuildReceipt(root) {
  const html = await readFile(path.join(root, "index.html"));
  const assets = requiredAssetPaths(html.toString("utf8"));
  if (assets.length === 0) throw new Error("Desktop renderer has no entry assets");
  for (const asset of assets) {
    const resolved = path.resolve(root, asset);
    if (!resolved.startsWith(`${path.resolve(root)}${path.sep}`) ||
        !(await stat(resolved)).isFile()) {
      throw new Error(`Desktop renderer entry asset is unavailable: ${asset}`);
    }
  }
  const receipt = {
    schema: "casimir_renderer_build_complete/1",
    completedAt: new Date().toISOString(),
    indexSha256: sha256(html),
    assets,
  };
  await writeFile(path.join(root, rendererBuildReceiptName), `${JSON.stringify(receipt, null, 2)}\n`);
  return receipt;
}
