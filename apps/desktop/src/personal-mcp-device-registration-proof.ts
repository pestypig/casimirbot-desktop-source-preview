import crypto, { type JsonWebKey } from "node:crypto";
import { personalTotpDeviceRegistrationProofFieldsMessage } from
  "../../../shared/personal-totp-device-registration-proof";
import { PersonalMcpInstallationKeyStore } from
  "./personal-mcp-installation-key-store";

const deny = (): never => {
  throw new Error("personal_mcp_device_registration_proof_required");
};

export async function preparePersonalMcpDeviceRegistration(
  store: PersonalMcpInstallationKeyStore,
): Promise<Readonly<{ installationId: string; deviceId: string;
  publicJwk: JsonWebKey }>> {
  const key = await store.createForRegistration();
  return Object.freeze({ installationId: store.context.installationId,
    deviceId: store.context.deviceId, publicJwk: key.publicJwk });
}

export async function signPersonalMcpDeviceRegistration(input: Readonly<{
  store: PersonalMcpInstallationKeyStore;
  intentId: string;
  nonce: string;
  domainProfileId: string;
  domainSessionBindingSha256: string;
  auth0Subject: string;
  installationId: string;
  deviceId: string;
  domainServiceEpoch: string;
}>): Promise<string> {
  if (input.auth0Subject !== input.store.context.auth0Subject ||
      input.installationId !== input.store.context.installationId ||
      input.deviceId !== input.store.context.deviceId) deny();
  const key = (await input.store.read()) ?? deny();
  const message = personalTotpDeviceRegistrationProofFieldsMessage({
    intentId: input.intentId, nonce: input.nonce,
    domainProfileId: input.domainProfileId,
    domainSessionBindingSha256: input.domainSessionBindingSha256,
    auth0Subject: input.auth0Subject,
    installationId: input.installationId,
    deviceId: input.deviceId,
    keyThumbprint: key.keyThumbprint,
    domainServiceEpoch: input.domainServiceEpoch,
  });
  const signature = crypto.sign(null, Buffer.from(message), key.privateKey)
    .toString("base64url");
  if (!/^[A-Za-z0-9_-]{86}$/u.test(signature)) deny();
  return signature;
}
