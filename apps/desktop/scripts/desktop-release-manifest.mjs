import { createPrivateKey, createPublicKey, sign, verify } from "node:crypto";

const fail = (message) => {
  throw new Error(`[desktop-release-manifest] ${message}`);
};

const requireEd25519Key = (key, type) => {
  if (typeof key !== "string" || !key.trim()) fail(`${type} key is required`);
  let parsed;
  try { parsed = type === "private" ? createPrivateKey(key) : createPublicKey(key); }
  catch { fail(`${type} key is invalid`); }
  if (parsed.asymmetricKeyType !== "ed25519") fail(`${type} key must be Ed25519`);
  return parsed;
};

export const signDesktopReleaseManifest = (manifestBytes, privateKeyPem) => {
  const key = requireEd25519Key(privateKeyPem, "private");
  return sign(null, manifestBytes, key);
};

export const verifyDesktopReleaseManifest = (manifestBytes, signatureBytes, publicKeyPem) => {
  try {
    return verify(null, manifestBytes, requireEd25519Key(publicKeyPem, "public"), signatureBytes);
  } catch {
    return false;
  }
};

export const assertReleaseManifestKeyPair = (privateKeyPem, publicKeyPem) => {
  const privatePublicKey = createPublicKey(requireEd25519Key(privateKeyPem, "private"));
  const publicKey = requireEd25519Key(publicKeyPem, "public");
  if (!privatePublicKey.export({ type: "spki", format: "der" }).equals(
    publicKey.export({ type: "spki", format: "der" }),
  )) fail("private and public keys do not match");
};
