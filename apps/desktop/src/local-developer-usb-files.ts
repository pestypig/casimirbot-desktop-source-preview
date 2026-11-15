import { closeSync, fstatSync, lstatSync, openSync, readSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const GRANT_FILE_PATTERN = /^casimir-dev-grant-[a-f0-9-]{36}\.json$/iu;

export const readDeveloperUsbDocument = (filePath: string): unknown => {
  if (!filePath.toLowerCase().endsWith(".json") || lstatSync(filePath).isSymbolicLink()) throw Error("developer_document_invalid");
  const fd = openSync(filePath, "r");
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.size > 128 * 1024 || stat.size < 2) throw Error("developer_document_invalid");
    const bytes = Buffer.alloc(128 * 1024 + 1);
    let length = 0;
    while (length < bytes.length) {
      const count = readSync(fd, bytes, length, bytes.length - length, null);
      if (!count) break;
      length += count;
    }
    if (length > 128 * 1024) throw Error("developer_document_invalid");
    return JSON.parse(bytes.subarray(0, length).toString("utf8"));
  } finally { closeSync(fd); }
};
export const writeDeveloperUsbDocument = (filePath: string, document: object) => {
  if (!filePath.toLowerCase().endsWith(".json")) throw Error("developer_document_invalid");
  const bytes = `${JSON.stringify(document, null, 2)}\n`;
  if (Buffer.byteLength(bytes) > 128 * 1024) throw Error("developer_document_invalid");
  // Never overwrite an existing USB file; updated bundles receive fresh names.
  writeFileSync(filePath, bytes, { flag: "wx", mode: 0o600 });
};

export const readDeveloperUsbGrantCandidates = (root = "D:\\"): unknown[] => {
  let entries;
  try { entries = readdirSync(root, { withFileTypes: true }); }
  catch { return []; }
  const candidates = entries.filter(entry =>
    entry.isFile() && GRANT_FILE_PATTERN.test(entry.name))
    .map(entry => {
      const filePath = path.join(root, entry.name);
      try { return { filePath, modifiedAt: lstatSync(filePath).mtimeMs }; }
      catch { return null; }
    })
    .filter((entry): entry is { filePath: string; modifiedAt: number } => entry !== null)
    .sort((a, b) => b.modifiedAt - a.modifiedAt)
    .slice(0, 32);
  const documents: unknown[] = [];
  for (const candidate of candidates) {
    try { documents.push(readDeveloperUsbDocument(candidate.filePath)); }
    catch { /* A damaged or replaced public file conveys no authority. */ }
  }
  return documents;
};
