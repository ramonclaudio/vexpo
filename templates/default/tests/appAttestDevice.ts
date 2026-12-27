/// <reference types="node" />
import { createHash, sign, KeyObject } from "node:crypto";
import { isoCBOR } from "@simplewebauthn/server/helpers";
import * as x509 from "@peculiar/x509";

const sha256 = (data: string | Uint8Array) => createHash("sha256").update(data).digest();
const P384 = { name: "ECDSA", namedCurve: "P-384", hash: "SHA-384" };
const P256 = { name: "ECDSA", namedCurve: "P-256", hash: "SHA-256" };
const NONCE_OID = "1.2.840.113635.100.8.2";
const usages: KeyUsage[] = ["sign", "verify"];

export async function appAttestDevice(appId: string) {
  x509.cryptoProvider.set(crypto);
  const [rootKeys, caKeys] = [
    await crypto.subtle.generateKey(P384, true, usages),
    await crypto.subtle.generateKey(P384, true, usages),
  ];
  const dates = { notBefore: new Date(0), notAfter: new Date(Date.UTC(2045, 0)) };
  const root = await x509.X509CertificateGenerator.createSelfSigned({
    ...dates,
    name: "CN=Test Root",
    keys: rootKeys,
    signingAlgorithm: P384,
  });
  const ca = await x509.X509CertificateGenerator.create({
    ...dates,
    subject: "CN=Test CA",
    issuer: root.subject,
    publicKey: caKeys.publicKey,
    signingKey: rootKeys.privateKey,
    signingAlgorithm: P384,
  });

  const keys = new Map<string, { pair: CryptoKeyPair; counter: number }>();
  const authData = (counter: number, ...rest: Uint8Array[]) => {
    const count = Buffer.alloc(4);
    count.writeUInt32BE(counter);
    return Buffer.concat([sha256(appId), Buffer.from([rest.length ? 0x40 : 0]), count, ...rest]);
  };

  return {
    root: root.toString("pem"),
    forgetKeys: () => keys.clear(),
    generateKeyAsync: async () => {
      const pair = await crypto.subtle.generateKey(P256, true, usages);
      const point = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
      const keyId = sha256(point).toString("base64");
      keys.set(keyId, { pair, counter: 0 });
      return keyId;
    },
    attestKeyAsync: async (keyId: string, challenge: string) => {
      const { pair } = keys.get(keyId)!;
      const point = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
      const cose = new Map<number, number | Uint8Array>([
        [1, 2],
        [3, -7],
        [-1, 1],
        [-2, point.slice(1, 33)],
        [-3, point.slice(33)],
      ]);
      const id = Buffer.from(keyId, "base64");
      const aaguid = Buffer.from("appattest".padEnd(16, "\0"));
      const data = authData(0, aaguid, Buffer.from([0, 32]), id, isoCBOR.encode(cose as never));
      const nonce = sha256(Buffer.concat([data, sha256(challenge)]));
      const leaf = await x509.X509CertificateGenerator.create({
        ...dates,
        subject: "CN=Test key",
        issuer: ca.subject,
        publicKey: pair.publicKey,
        signingKey: caKeys.privateKey,
        signingAlgorithm: { ...P384, hash: "SHA-256" },
        extensions: [
          new x509.Extension(NONCE_OID, false, Buffer.concat([Buffer.from("3024a1220420", "hex"), nonce])),
        ],
      });
      const x5c = [new Uint8Array(leaf.rawData), new Uint8Array(ca.rawData)];
      const statement = new Map<string, unknown>([["x5c", x5c]]);
      const object = new Map<string, unknown>([["fmt", "apple-appattest"], ["attStmt", statement]]);
      object.set("authData", new Uint8Array(data));
      return Buffer.from(isoCBOR.encode(object as never)).toString("base64");
    },
    generateAssertionAsync: async (keyId: string, message: string) => {
      const key = keys.get(keyId);
      if (!key) throw new Error("ERR_APP_INTEGRITY_INVALID_KEY");
      const data = authData(++key.counter);
      const nonce = sha256(Buffer.concat([data, sha256(message)]));
      const signature = sign("sha256", nonce, KeyObject.from(key.pair.privateKey));
      const assertion = new Map([
        ["signature", new Uint8Array(signature)],
        ["authenticatorData", new Uint8Array(data)],
      ]);
      return Buffer.from(isoCBOR.encode(assertion)).toString("base64");
    },
  };
}
