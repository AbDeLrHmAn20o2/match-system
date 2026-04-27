export function normalizeBaseUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(withProtocol);
    return parsed.origin.replace(/\/+$/, "");
  } catch {
    return "";
  }
}

export function resolvePublicBaseUrl(): string {
  const configuredBase = normalizeBaseUrl(
    process.env.NEXT_PUBLIC_APP_URL || "",
  );
  if (configuredBase) return configuredBase;

  if (typeof window !== "undefined") {
    return window.location.origin.replace(/\/+$/, "");
  }

  return "";
}

export function buildJoinUrl(roomId: string): string {
  const baseUrl = resolvePublicBaseUrl();
  const normalizedRoomId = roomId.trim().toUpperCase();
  if (!baseUrl) return `/join?room=${encodeURIComponent(normalizedRoomId)}`;
  return `${baseUrl}/join?room=${encodeURIComponent(normalizedRoomId)}`;
}

export function isLocalBaseUrl(baseUrl: string): boolean {
  if (!baseUrl) return false;
  try {
    const parsed = new URL(baseUrl);
    return /localhost|127\.0\.0\.1/i.test(parsed.hostname);
  } catch {
    return false;
  }
}
