import { createHash } from "node:crypto";

// Authenticode adds a certificate table and may update the PE checksum. Compare
// every other byte so signing cannot hide a changed bundled executable.
const peLayout = (bytes) => {
  if (bytes.length < 0x40 || bytes.toString("ascii", 0, 2) !== "MZ") return null;
  const peOffset = bytes.readUInt32LE(0x3c);
  if (peOffset + 26 > bytes.length || bytes.toString("ascii", peOffset, peOffset + 4) !== "PE\0\0") return null;
  const optionalOffset = peOffset + 24;
  const optionalSize = bytes.readUInt16LE(peOffset + 20);
  const magic = bytes.readUInt16LE(optionalOffset);
  const directoryOffset = magic === 0x10b ? optionalOffset + 96 : magic === 0x20b ? optionalOffset + 112 : -1;
  const securityOffset = directoryOffset + 8 * 4;
  const checksumOffset = optionalOffset + 64;
  if (directoryOffset < 0 || optionalSize < securityOffset + 8 - optionalOffset ||
      bytes.length < securityOffset + 8 || bytes.length < checksumOffset + 4) return null;
  const directoryCountOffset = magic === 0x10b ? optionalOffset + 92 : optionalOffset + 108;
  if (bytes.readUInt32LE(directoryCountOffset) < 5) return null;
  return {
    checksumOffset,
    securityOffset,
    certificateOffset: bytes.readUInt32LE(securityOffset),
    certificateSize: bytes.readUInt32LE(securityOffset + 4),
  };
};

export const isSignedCopyOfStagedPe = (staged, packed) => {
  const original = peLayout(staged);
  const signed = peLayout(packed);
  if (!original || !signed || original.checksumOffset !== signed.checksumOffset ||
      original.securityOffset !== signed.securityOffset ||
      original.certificateOffset !== 0 || original.certificateSize !== 0 ||
      signed.certificateOffset % 8 !== 0 || signed.certificateSize < 8 ||
      signed.certificateOffset < staged.length ||
      signed.certificateOffset - staged.length > 7 ||
      signed.certificateOffset + signed.certificateSize !== packed.length ||
      packed.subarray(staged.length, signed.certificateOffset).some((byte) => byte !== 0)) {
    return false;
  }
  const excluded = [
    [original.checksumOffset, original.checksumOffset + 4],
    [original.securityOffset, original.securityOffset + 8],
  ];
  let cursor = 0;
  for (const [start, end] of excluded) {
    if (!staged.subarray(cursor, start).equals(packed.subarray(cursor, start))) return false;
    cursor = end;
  }
  return staged.subarray(cursor).equals(packed.subarray(cursor, staged.length));
};

export const peExecutableContentSha256 = (bytes, unsignedLength = bytes.length) => {
  const layout = peLayout(bytes);
  if (!layout || !Number.isSafeInteger(unsignedLength) || unsignedLength < layout.securityOffset + 8 ||
      unsignedLength > bytes.length) return null;
  if (layout.certificateOffset === 0 && layout.certificateSize === 0) {
    if (unsignedLength !== bytes.length) return null;
  } else if (layout.certificateOffset % 8 !== 0 || layout.certificateSize < 8 ||
      layout.certificateOffset < unsignedLength ||
      layout.certificateOffset - unsignedLength > 7 ||
      layout.certificateOffset + layout.certificateSize !== bytes.length ||
      bytes.subarray(unsignedLength, layout.certificateOffset).some((byte) => byte !== 0)) {
    return null;
  }
  const hash = createHash("sha256");
  hash.update(bytes.subarray(0, layout.checksumOffset));
  hash.update(bytes.subarray(layout.checksumOffset + 4, layout.securityOffset));
  hash.update(bytes.subarray(layout.securityOffset + 8, unsignedLength));
  return hash.digest("hex");
};
