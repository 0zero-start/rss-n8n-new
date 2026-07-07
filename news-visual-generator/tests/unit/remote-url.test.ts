import { describe, expect, it } from "vitest";
import {
  assertSafeRemoteUrl,
  fetchSafeRemoteAsset,
  resolveSafeRemoteUrl,
  type HostResolver,
  type RedirectResolver
} from "../../src/assets/remote-url";

const publicResolver: HostResolver = async () => ["93.184.216.34"];

describe("safe remote URL validation", () => {
  it.each([
    ["http://127.0.0.1/a.png", ["127.0.0.1"]],
    ["http://169.254.169.254/latest/meta-data", ["169.254.169.254"]],
    ["http://10.0.0.2/a.png", ["10.0.0.2"]],
    ["http://172.16.0.2/a.png", ["172.16.0.2"]],
    ["http://192.168.1.10/a.png", ["192.168.1.10"]],
    ["http://[::1]/a.png", ["::1"]],
    ["http://internal.example/a.png", ["fc00::1"]]
  ])("blocks private URL %s", async (url, addresses) => {
    const resolver: HostResolver = async () => addresses;

    await expect(assertSafeRemoteUrl(url, resolver)).rejects.toThrow(
      "REMOTE_URL_BLOCKED"
    );
  });

  it.each(["ftp://example.com/a.png", "javascript:alert(1)"])(
    "blocks unsupported scheme %s",
    async (url) => {
      await expect(assertSafeRemoteUrl(url, publicResolver)).rejects.toThrow(
        "REMOTE_URL_UNSUPPORTED_PROTOCOL"
      );
    }
  );

  it("accepts public HTTP and HTTPS URLs", async () => {
    await expect(
      assertSafeRemoteUrl("http://example.com/a.png", publicResolver)
    ).resolves.toMatchObject({ protocol: "http:" });
    await expect(
      assertSafeRemoteUrl("https://example.com/a.png", publicResolver)
    ).resolves.toMatchObject({ protocol: "https:" });
  });

  it("revalidates redirect targets", async () => {
    const resolver: HostResolver = async (hostname) =>
      hostname === "safe.example" ? ["93.184.216.34"] : ["127.0.0.1"];
    const redirects: RedirectResolver = async () =>
      "http://localhost/secret.png";

    await expect(
      resolveSafeRemoteUrl("https://safe.example/a.png", {
        resolver,
        redirects
      })
    ).rejects.toThrow("REMOTE_URL_BLOCKED");
  });

  it("limits redirects to three hops", async () => {
    const redirects: RedirectResolver = async (url) =>
      `https://example.com/${url.pathname.slice(1)}-next`;

    await expect(
      resolveSafeRemoteUrl("https://example.com/a.png", {
        resolver: publicResolver,
        redirects
      })
    ).rejects.toThrow("REMOTE_URL_TOO_MANY_REDIRECTS");
  });

  it("streams remote bytes up to the configured byte limit", async () => {
    const fetcher = async () =>
      new Response(
        new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(new Uint8Array([1, 2, 3]));
            controller.enqueue(new Uint8Array([4, 5, 6]));
            controller.close();
          }
        })
      );

    await expect(
      fetchSafeRemoteAsset("https://example.com/a.png", {
        fetcher,
        maxBytes: 5,
        resolver: publicResolver
      })
    ).rejects.toThrow("REMOTE_BODY_TOO_LARGE");
  });
});
