import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export type HostResolver = (hostname: string) => Promise<string[]>;
export type RedirectResolver = (url: URL) => Promise<string | null | undefined>;

export const REMOTE_URL_LIMITS = {
  bytes: 15 * 1024 * 1024,
  redirects: 3
} as const;

export const defaultHostResolver: HostResolver = async (hostname) => {
  const records = await lookup(hostname, { all: true, verbatim: true });
  return records.map((record) => record.address);
};

function normalizeHostname(hostname: string): string {
  return hostname.replace(/^\[/, "").replace(/\]$/, "").toLowerCase();
}

function parseIpv4(address: string): number[] | null {
  const parts = address.split(".");
  if (parts.length !== 4) return null;

  const octets = parts.map((part) => Number(part));
  if (
    octets.some(
      (octet, index) =>
        !Number.isInteger(octet) ||
        octet < 0 ||
        octet > 255 ||
        String(octet) !== parts[index]
    )
  ) {
    return null;
  }

  return octets;
}

function isBlockedIpv4(address: string): boolean {
  const octets = parseIpv4(address);
  if (!octets) return false;

  const [a, b] = octets;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224
  );
}

function isBlockedIpv6(address: string): boolean {
  const normalized = address.toLowerCase();
  if (normalized.startsWith("::ffff:")) {
    return isBlockedIpv4(normalized.slice("::ffff:".length));
  }

  return (
    normalized === "::" ||
    normalized === "::1" ||
    normalized.startsWith("fe80:") ||
    normalized.startsWith("fc") ||
    normalized.startsWith("fd") ||
    normalized.startsWith("ff")
  );
}

function isBlockedAddress(address: string): boolean {
  const ipVersion = isIP(address);
  if (ipVersion === 4) return isBlockedIpv4(address);
  if (ipVersion === 6) return isBlockedIpv6(address);
  return true;
}

function parseRemoteUrl(input: string | URL): URL {
  try {
    return input instanceof URL ? input : new URL(input);
  } catch {
    throw new Error("REMOTE_URL_INVALID");
  }
}

export async function assertSafeRemoteUrl(
  input: string | URL,
  resolver: HostResolver = defaultHostResolver
): Promise<URL> {
  const url = parseRemoteUrl(input);

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("REMOTE_URL_UNSUPPORTED_PROTOCOL");
  }

  const hostname = normalizeHostname(url.hostname);
  const addresses = isIP(hostname) ? [hostname] : await resolver(hostname);

  if (addresses.length === 0 || addresses.some(isBlockedAddress)) {
    throw new Error("REMOTE_URL_BLOCKED");
  }

  return url;
}

export async function resolveSafeRemoteUrl(
  input: string | URL,
  options: {
    resolver?: HostResolver;
    redirects?: RedirectResolver;
  } = {}
): Promise<URL> {
  const resolver = options.resolver ?? defaultHostResolver;
  const redirects = options.redirects ?? (async () => null);
  let current = parseRemoteUrl(input);

  for (let redirectCount = 0; ; redirectCount += 1) {
    current = await assertSafeRemoteUrl(current, resolver);
    const location = await redirects(current);
    if (!location) return current;

    if (redirectCount >= REMOTE_URL_LIMITS.redirects) {
      throw new Error("REMOTE_URL_TOO_MANY_REDIRECTS");
    }

    current = new URL(location, current);
  }
}

async function readLimitedResponseBody(
  response: Response,
  maxBytes: number
): Promise<Buffer> {
  if (!response.body) {
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.byteLength > maxBytes) throw new Error("REMOTE_BODY_TOO_LARGE");
    return bytes;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;

    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new Error("REMOTE_BODY_TOO_LARGE");
    }

    chunks.push(value);
  }

  return Buffer.concat(chunks);
}

export async function fetchSafeRemoteAsset(
  input: string | URL,
  options: {
    fetcher?: typeof fetch;
    maxBytes?: number;
    resolver?: HostResolver;
  } = {}
): Promise<Buffer> {
  const fetcher = options.fetcher ?? fetch;
  const maxBytes = options.maxBytes ?? REMOTE_URL_LIMITS.bytes;
  const resolver = options.resolver ?? defaultHostResolver;
  let current = parseRemoteUrl(input);

  for (let redirectCount = 0; ; redirectCount += 1) {
    current = await assertSafeRemoteUrl(current, resolver);
    const response = await fetcher(current, { redirect: "manual" });

    if (
      response.status >= 300 &&
      response.status < 400 &&
      response.headers.has("location")
    ) {
      if (redirectCount >= REMOTE_URL_LIMITS.redirects) {
        throw new Error("REMOTE_URL_TOO_MANY_REDIRECTS");
      }

      current = new URL(response.headers.get("location")!, current);
      continue;
    }

    if (!response.ok) {
      throw new Error("REMOTE_FETCH_FAILED");
    }

    return readLimitedResponseBody(response, maxBytes);
  }
}
