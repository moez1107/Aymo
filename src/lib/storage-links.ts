export const MEDIA_PATH_PREFIX = "media-path:";
export const PRIVATE_MEDIA_URL_TTL_SECONDS = 10 * 60;

export function mediaStorageValue(path: string): string {
  return `${MEDIA_PATH_PREFIX}${path}`;
}

export function parsePrivateMediaMessage(body: string): { body: string; path: string | null } {
  const marker = body.match(/\[\[private-media:([^\]]+)\]\]/);
  if (!marker?.[1]) return { body, path: null };
  try {
    const path = decodeURIComponent(marker[1]);
    return { body: body.replace(marker[0], "").trim(), path: path && !path.startsWith("/") ? path : null };
  } catch {
    return { body: body.replace(marker[0], "").trim(), path: null };
  }
}

export function mediaObjectPath(value: string | null | undefined): string | null {
  if (!value) return null;
  if (value.startsWith(MEDIA_PATH_PREFIX)) {
    const path = value.slice(MEDIA_PATH_PREFIX.length).trim();
    return path && !path.startsWith("/") ? path : null;
  }

  try {
    const pathname = new URL(value).pathname;
    for (const prefix of [
      "/storage/v1/object/sign/media/",
      "/storage/v1/object/public/media/",
    ]) {
      const index = pathname.indexOf(prefix);
      if (index >= 0) {
        const path = decodeURIComponent(pathname.slice(index + prefix.length));
        return path && !path.startsWith("/") ? path : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function safeExternalFileUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.username || url.password) return null;
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}