import { closeSync, fstatSync, lstatSync, openSync, readSync, writeFileSync } from "node:fs";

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
