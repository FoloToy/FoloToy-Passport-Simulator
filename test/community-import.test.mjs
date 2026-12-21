import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";

import {
  COMMUNITY_ORIGIN,
  COMMUNITY_DOWNLOAD_RETRIES,
  CommunityImportError,
  fetchCommunityFirmware,
  parseCommunityPlayUrl,
} from "../community-import.mjs";
import { COMMUNITY_ORIGIN as PUBLIC_COMMUNITY_ORIGIN } from "../public/firmware.js";

test("shares the community origin with the browser URL resolver", () => {
  assert.equal(COMMUNITY_ORIGIN, PUBLIC_COMMUNITY_ORIGIN);
});

test("parses supported FoloToy community detail URLs", () => {
  assert.deepEqual(
    parseCommunityPlayUrl("https://ai-passport.folotoy.cn/plays/71/"),
    { kind: "id", value: "71" },
  );
  assert.deepEqual(
    parseCommunityPlayUrl("https://ai-passport.folotoy.cn/en/plays/answer-book/"),
    { kind: "slug", value: "answer-book" },
  );
  assert.deepEqual(
    parseCommunityPlayUrl("https://ai-passport.folotoy.cn/plays/community/61/doom/"),
    { kind: "id", value: "61" },
  );
  assert.deepEqual(
    parseCommunityPlayUrl("https://ai-passport.folotoy.com/zh/plays/71/", {
      communityOrigin: "https://ai-passport.folotoy.com",
    }),
    { kind: "id", value: "71" },
  );
});

test("downloads firmware from a configured overseas community origin", async () => {
  const bytes = new Uint8Array([0xe9, 0x03, 0x02, 0x01]);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(String(url));
    if (String(url).includes("/api/plays/id/42")) {
      return Response.json({
        ok: true,
        play: {
          slug: "space-pong",
          status: "published",
          title: { zh: "太空乒乓", en: "Space Pong" },
          firmware: {
            available: true,
            format: "esp-merged-0x0",
            size: bytes.byteLength,
            sha256,
            url: "/api/download/community/42",
          },
        },
      });
    }
    return new Response(bytes, {
      headers: {
        "content-length": String(bytes.byteLength),
        "content-type": "application/octet-stream",
      },
    });
  };

  const result = await fetchCommunityFirmware(
    "https://ai-passport.folotoy.com/plays/42/",
    fetchImpl,
    { communityOrigin: "https://ai-passport.folotoy.com" },
  );
  assert.equal(result.title, "Space Pong");
  assert.equal(result.slug, "space-pong");
  assert.equal(result.sha256, sha256);
  assert.deepEqual(calls, [
    "https://ai-passport.folotoy.com/api/plays/id/42",
    "https://ai-passport.folotoy.com/api/download/community/42",
  ]);
  assert.throws(
    () => parseCommunityPlayUrl("https://ai-passport.folotoy.cn/plays/42/", {
      communityOrigin: "https://ai-passport.folotoy.com",
    }),
    /ai-passport\.folotoy\.com/,
  );
});

test("rejects list pages, non-HTTPS origins, and unrelated hosts", () => {
  for (const value of [
    "https://ai-passport.folotoy.cn/plays/",
    "http://ai-passport.folotoy.cn/plays/71/",
    "https://example.com/plays/71/",
    "https://ai-passport.folotoy.cn/guides/71/",
  ]) {
    assert.throws(() => parseCommunityPlayUrl(value), CommunityImportError);
  }
});

test("downloads and verifies published merged firmware", async () => {
  const bytes = new Uint8Array([0xe9, 0x03, 0x02, 0x01]);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(String(url));
    if (String(url).includes("/api/plays/id/71")) {
      return Response.json({
        ok: true,
        play: {
          slug: "answer-book",
          status: "published",
          title: { zh: "答案之书" },
          firmware: {
            available: true,
            format: "esp-merged-0x0",
            size: bytes.byteLength,
            sha256,
            url: "/api/download/official/answer-book",
          },
        },
      });
    }
    return new Response(bytes, {
      headers: {
        "content-length": String(bytes.byteLength),
        "content-type": "application/octet-stream",
      },
    });
  };

  const result = await fetchCommunityFirmware(
    "https://ai-passport.folotoy.cn/plays/71/",
    fetchImpl,
  );
  assert.equal(result.title, "答案之书");
  assert.equal(result.slug, "answer-book");
  assert.equal(result.sha256, sha256);
  assert.deepEqual(result.bytes, Buffer.from(bytes));
  assert.deepEqual(calls, [
    "https://ai-passport.folotoy.cn/api/plays/id/71",
    "https://ai-passport.folotoy.cn/api/download/official/answer-book",
  ]);
});

test("retries timed-out firmware downloads up to three times", async () => {
  const bytes = new Uint8Array([0xe9, 0x03, 0x02, 0x01]);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const retryDelays = [];
  const retryEvents = [];
  let downloadAttempts = 0;
  const fetchImpl = async (url) => {
    if (String(url).includes("/api/plays/id/71")) {
      return Response.json({
        ok: true,
        play: {
          slug: "answer-book",
          status: "published",
          title: { zh: "答案之书" },
          firmware: {
            available: true,
            format: "esp-merged-0x0",
            size: bytes.byteLength,
            sha256,
            url: "/api/download/official/answer-book",
          },
        },
      });
    }
    downloadAttempts += 1;
    if (downloadAttempts <= COMMUNITY_DOWNLOAD_RETRIES) {
      const error = new Error("download timed out");
      error.name = "TimeoutError";
      throw error;
    }
    return new Response(bytes);
  };

  const result = await fetchCommunityFirmware(
    "https://ai-passport.folotoy.cn/plays/71/",
    fetchImpl,
    {
      onRetry: (event) => retryEvents.push(event),
      retryDelay: async (delayMs) => retryDelays.push(delayMs),
    },
  );

  assert.deepEqual(result.bytes, Buffer.from(bytes));
  assert.equal(downloadAttempts, COMMUNITY_DOWNLOAD_RETRIES + 1);
  assert.deepEqual(retryDelays, [250, 500, 1000]);
  assert.deepEqual(
    retryEvents.map(({ attempt, delayMs, error }) => ({
      attempt,
      delayMs,
      error: error.message,
    })),
    [
      { attempt: 1, delayMs: 250, error: "download timed out" },
      { attempt: 2, delayMs: 500, error: "download timed out" },
      { attempt: 3, delayMs: 1000, error: "download timed out" },
    ],
  );
});

test("reports a timeout only after all firmware download retries fail", async () => {
  const bytes = new Uint8Array([0xe9, 0x03, 0x02, 0x01]);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  let downloadAttempts = 0;
  const fetchImpl = async (url) => {
    if (String(url).includes("/api/plays/id/71")) {
      return Response.json({
        ok: true,
        play: {
          slug: "answer-book",
          status: "published",
          title: { zh: "答案之书" },
          firmware: {
            available: true,
            format: "esp-merged-0x0",
            size: bytes.byteLength,
            sha256,
            url: "/api/download/official/answer-book",
          },
        },
      });
    }
    downloadAttempts += 1;
    const error = new Error("download timed out");
    error.name = "TimeoutError";
    throw error;
  };

  await assert.rejects(
    fetchCommunityFirmware(
      "https://ai-passport.folotoy.cn/plays/71/",
      fetchImpl,
      { retryDelay: async () => {} },
    ),
    { name: "TimeoutError", message: "download timed out" },
  );
  assert.equal(downloadAttempts, COMMUNITY_DOWNLOAD_RETRIES + 1);
});

test("preserves upstream status and request ID after download retries fail", async () => {
  const bytes = new Uint8Array([0xe9, 0x03, 0x02, 0x01]);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const fetchImpl = async (url) => {
    if (String(url).includes("/api/plays/id/71")) {
      return Response.json({
        ok: true,
        play: {
          slug: "answer-book",
          status: "published",
          title: { zh: "答案之书" },
          firmware: {
            available: true,
            format: "esp-merged-0x0",
            size: bytes.byteLength,
            sha256,
            url: "/api/download/official/answer-book",
          },
        },
      });
    }
    return Response.json(
      { detail: "操作过于频繁，请稍后再试" },
      {
        status: 429,
        headers: {
          "retry-after": "60",
          "x-request-id": "community-request-123",
        },
      },
    );
  };

  await assert.rejects(
    fetchCommunityFirmware(
      "https://ai-passport.folotoy.cn/plays/71/",
      fetchImpl,
      { retryDelay: async () => {} },
    ),
    (error) => {
      assert.equal(error.status, 502);
      assert.equal(error.attempts, COMMUNITY_DOWNLOAD_RETRIES + 1);
      assert.deepEqual(error.details, {
        upstream_stage: "firmware_download",
        upstream_status: 429,
        upstream_status_text: "",
        upstream_request_id: "community-request-123",
        retry_after: "60",
      });
      return true;
    },
  );
});

test("rejects firmware whose bytes do not match published SHA-256", async () => {
  const bytes = new Uint8Array([0xe9, 0x03, 0x02, 0x01]);
  const fetchImpl = async (url) => {
    if (String(url).includes("/api/plays/answer-book")) {
      return Response.json({
        ok: true,
        play: {
          slug: "answer-book",
          status: "published",
          title: { en: "Answer Book" },
          firmware: {
            available: true,
            format: "esp-merged-0x0",
            size: bytes.byteLength,
            sha256: "0".repeat(64),
            url: "/api/download/official/answer-book",
          },
        },
      });
    }
    return new Response(bytes);
  };

  await assert.rejects(
    fetchCommunityFirmware(
      "https://ai-passport.folotoy.cn/plays/answer-book/",
      fetchImpl,
      { retryDelay: async () => {} },
    ),
    /SHA-256 校验失败/,
  );
});

test("follows a single validated 302 redirect to the firmware CDN", async () => {
  const bytes = new Uint8Array([0xe9, 0x03, 0x02, 0x01, 0xaa, 0xbb]);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const cdnUrl = `https://s.folotoy.cn/firmwares/sha256/${sha256}.bin`;
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({
      url: String(url),
      redirect: init?.redirect,
      purpose: init?.headers?.["x-ai-passport-download-purpose"],
    });
    if (String(url).includes("/api/plays/id/3291")) {
      return Response.json({
        ok: true,
        play: {
          slug: "community-cb38f477",
          status: "published",
          title: { zh: "飞越云墟", en: "Cloud Dash" },
          firmware: {
            available: true,
            format: "esp-merged-0x0",
            size: bytes.byteLength,
            sha256,
            url: "/api/download/community/community-cb38f477",
          },
        },
      });
    }
    if (String(url).includes("/api/download/community/community-cb38f477")) {
      return new Response(null, {
        status: 302,
        headers: {
          location: cdnUrl,
          "x-ai-passport-firmware-delivery": "cdn-redirect",
        },
      });
    }
    assert.equal(String(url), cdnUrl);
    return new Response(bytes, {
      headers: {
        "content-length": String(bytes.byteLength),
        "content-type": "application/octet-stream",
      },
    });
  };

  const result = await fetchCommunityFirmware(
    "https://ai-passport.folotoy.cn/plays/3291/",
    fetchImpl,
  );
  assert.equal(result.title, "飞越云墟");
  assert.equal(result.slug, "community-cb38f477");
  assert.equal(result.sha256, sha256);
  assert.deepEqual(result.bytes, Buffer.from(bytes));
  assert.deepEqual(calls, [
    { url: "https://ai-passport.folotoy.cn/api/plays/id/3291", redirect: "error", purpose: undefined },
    { url: "https://ai-passport.folotoy.cn/api/download/community/community-cb38f477", redirect: "manual", purpose: "sync" },
    { url: cdnUrl, redirect: "error", purpose: undefined },
  ]);
});

test("rejects firmware redirects to untrusted hosts or unexpected CDN paths", async () => {
  const bytes = new Uint8Array([0xe9, 0x03, 0x02, 0x01]);
  const sha256 = createHash("sha256").update(bytes).digest("hex");

  for (const badLocation of [
    "https://evil.example/firmwares/sha256/abc.bin",
    "http://s.folotoy.cn/firmwares/sha256/abc.bin",
    "https://s.folotoy.cn/tools/not-firmware.bin",
    "http://127.0.0.1:8080/firmwares/abc.bin",
  ]) {
    let downloadCalls = 0;
    const fetchImpl = async (url) => {
      if (String(url).includes("/api/plays/id/3291")) {
        return Response.json({
          ok: true,
          play: {
            slug: "community-cb38f477",
            status: "published",
            title: { zh: "飞越云墟" },
            firmware: {
              available: true,
              format: "esp-merged-0x0",
              size: bytes.byteLength,
              sha256,
              url: "/api/download/community/community-cb38f477",
            },
          },
        });
      }
      downloadCalls += 1;
      return new Response(null, {
        status: 302,
        headers: { location: badLocation },
      });
    };

    await assert.rejects(
      fetchCommunityFirmware("https://ai-passport.folotoy.cn/plays/3291/", fetchImpl, {
        retryDelay: async () => {},
      }),
      /社区固件下载地址无效/,
    );
    assert.equal(downloadCalls, 1, `should not retry or follow ${badLocation}`);
  }
});
