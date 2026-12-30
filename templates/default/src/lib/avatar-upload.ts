import { File } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { Observe } from "expo-observe";

import { authClient } from "@/lib/auth-client";
import { env } from "@/lib/env";

export type AvatarUploadResult = { avatarUrl: string | null; uri: string } | { error: string };

const UPLOAD_FAILED = "Couldn't upload that photo. Please try again.";
const READ_FAILED = "Couldn't read that photo. Please try another one.";
const AVATAR_SIZE = 512;
const DECODE_SIZE = 2048;
const AVATAR_QUALITY = 0.8;

type AvatarAsset = { uri: string; mimeType?: string | null };

export async function uploadAvatar(asset: AvatarAsset): Promise<AvatarUploadResult> {
  const span = Observe.startSpan("avatar.upload", {
    attributes: { "avatar.type": asset.mimeType ?? "image/jpeg" },
  });
  const result = await upload(asset);
  span.end("error" in result ? { status: "error", message: result.error } : undefined);
  return result;
}

async function resize(uri: string): Promise<string | null> {
  try {
    const original = await ImageManipulator.manipulate(uri, {
      maxWidth: DECODE_SIZE,
      maxHeight: DECODE_SIZE,
    }).renderAsync();
    const side = Math.min(original.width, original.height);
    const image = await ImageManipulator.manipulate(original)
      .crop({
        originX: Math.floor((original.width - side) / 2),
        originY: Math.floor((original.height - side) / 2),
        width: side,
        height: side,
      })
      .resize({ width: AVATAR_SIZE, height: AVATAR_SIZE })
      .renderAsync();
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: AVATAR_QUALITY });
    return saved.uri;
  } catch (error) {
    Observe.reportError(error, { attributes: { "avatar.step": "resize" } });
    return null;
  }
}

async function upload(asset: AvatarAsset): Promise<AvatarUploadResult> {
  try {
    const { data } = await authClient.convex.token({ fetchOptions: { throw: false } });
    const token = data?.token;
    if (!token) return { error: "Your session expired. Sign in again." };

    const uri = await resize(asset.uri);
    if (!uri) return { error: READ_FAILED };

    const res = await fetch(`${env.convexSiteUrl}/avatar`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "image/jpeg",
      },
      body: new File(uri),
    });
    const body = (await res.json().catch(() => null)) as {
      avatarUrl?: string | null;
      error?: unknown;
    } | null;
    if (!res.ok) {
      return { error: typeof body?.error === "string" && body.error ? body.error : UPLOAD_FAILED };
    }
    return { avatarUrl: body?.avatarUrl ?? null, uri };
  } catch (error) {
    Observe.reportError(error, { attributes: { "avatar.step": "upload" } });
    return { error: UPLOAD_FAILED };
  }
}
