/// <reference types="node" />
import { createHash, generateKeyPairSync, randomBytes, sign } from "node:crypto";

const sha256 = (data: string | Buffer) => createHash("sha256").update(data).digest();
const hex = (text: string) => Buffer.from(text, "hex");
const text = (value: string) => Buffer.concat([Buffer.from([0x60 + value.length]), Buffer.from(value)]);

export function softwarePasskey(origin: string, site = origin) {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const { x, y } = publicKey.export({ format: "jwk" }) as { x: string; y: string };
  const id = randomBytes(16);
  const rpHash = sha256(new URL(site).hostname);
  let counter = 0;

  const authData = (flags: number) => {
    const count = Buffer.alloc(4);
    count.writeUInt32BE(counter++);
    return Buffer.concat([rpHash, Buffer.from([flags]), count]);
  };
  const clientData = (type: string, challenge: string) =>
    Buffer.from(JSON.stringify({ type, challenge, origin, crossOrigin: false }));
  const credential = (response: Record<string, string>) => ({
    id: id.toString("base64url"),
    rawId: id.toString("base64url"),
    type: "public-key",
    clientExtensionResults: {},
    response,
  });

  return {
    register(challenge: string) {
      const key = [hex("a5010203262001215820"), Buffer.from(x, "base64url")];
      key.push(hex("225820"), Buffer.from(y, "base64url"));
      const attested = [authData(0x45), Buffer.alloc(16), hex("0010"), id, ...key];
      const data = Buffer.concat(attested);
      const object = [hex("a3"), text("fmt"), text("none"), text("attStmt"), hex("a0")];
      object.push(text("authData"), Buffer.from([0x58, data.length]), data);
      return credential({
        clientDataJSON: clientData("webauthn.create", challenge).toString("base64url"),
        attestationObject: Buffer.concat(object).toString("base64url"),
      });
    },
    signIn(challenge: string) {
      const client = clientData("webauthn.get", challenge);
      const data = authData(0x05);
      return credential({
        clientDataJSON: client.toString("base64url"),
        authenticatorData: data.toString("base64url"),
        signature: sign("sha256", Buffer.concat([data, sha256(client)]), privateKey).toString("base64url"),
      });
    },
  };
}
