import * as AppIntegrity from "@expo/app-integrity";
import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";

import { env } from "./env";

const SAVED_KEY = "app-attest-key";

async function newKey(challenge: string): Promise<string> {
  const keyId = await AppIntegrity.generateKeyAsync();
  const attestation = await AppIntegrity.attestKeyAsync(keyId, challenge);
  const saved = await fetch(`${env.convexSiteUrl}/app-attest`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ keyId, challenge, attestation }),
  });
  if (!saved.ok) throw new Error(`App Attest key refused: ${saved.status}`);
  await SecureStore.setItemAsync(SAVED_KEY, keyId, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
  return keyId;
}

async function signed(
  url: string,
  init: RequestInit | undefined,
  challenge: string,
  savedKey: string | null,
): Promise<RequestInit> {
  const keyId = savedKey ?? (await newKey(challenge));
  const body = typeof init?.body === "string" ? init.body : "";
  const bodyHash = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, body);
  const message = [challenge, new URL(url).pathname, bodyHash].join("\n");
  const headers = new Headers(init?.headers);
  headers.set("x-app-attest-key", keyId);
  headers.set("x-app-attest-challenge", challenge);
  headers.set("x-app-attest-assertion", await AppIntegrity.generateAssertionAsync(keyId, message));
  return { ...init, headers };
}

export async function attestedFetch(
  input: string | URL | Request,
  init?: RequestInit,
): Promise<Response> {
  const url = input instanceof Request ? input.url : String(input);
  let response = await fetch(input, init);
  for (const attempt of ["saved key", "new key"]) {
    const challenge = response.status === 403 && response.headers.get("x-app-attest-challenge");
    if (!challenge || !AppIntegrity.isSupported) return response;
    try {
      const savedKey = attempt === "saved key" ? await SecureStore.getItemAsync(SAVED_KEY) : null;
      response = await fetch(url, await signed(url, init, challenge, savedKey));
    } catch (error) {
      if (__DEV__) console.warn("[AppAttest]", error instanceof Error ? error.message : error);
    }
  }
  return response;
}
