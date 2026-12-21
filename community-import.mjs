import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";

import {
  COMMUNITY_ORIGIN,
  MAX_FIRMWARE_BYTES,
  normalizeCommunityOrigin,
} from "./public/firmware.js";

export { COMMUNITY_ORIGIN, normalizeCommunityOrigin };

export const DEFAULT_FIRMWARE_CDN_ORIGINS = Object.freeze([
  "https://s.folotoy.cn",
]);

export function communityOriginFromEnv(env = process.env) {
  return normalizeCommunityOrigin(env.EMULATOR_COMMUNITY_ORIGIN, COMMUNITY_ORIGIN);
}

export function normalizeFirmwareCdnOrigins(
  values,
  fallback = DEFAULT_FIRMWARE_CDN_ORIGINS,
) {
  if (values === undefined || values === null) return [...fallback];
  const rawList = Array.isArray(values)
    ? values
    : String(values)
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean);
  if (rawList.length === 0) return [];
  return [...new Set(rawList.map((entry) => normalizeCommunityOrigin(entry)))];
}

export function firmwareCdnOriginsFromEnv(env = process.env) {
  if (env.EMULATOR_FIRMWARE_CDN_ORIGINS === undefined) {
    return [...DEFAULT_FIRMWARE_CDN_ORIGINS];
  }
  return normalizeFirmwareCdnOrigins(env.EMULATOR_FIRMWARE_CDN_ORIGINS);
}

export const COMMUNITY_DOWNLOAD_RETRIES = 3;
const COMMUNITY_RETRY_BASE_DELAY_MS = 250;
const COMMUNITY_CACHE_TTL_MS = 10 * 60 * 1000;
const COMMUNITY_CACHE_MAX_ENTRIES = 4;

export function createCommunityFirmwareCache({
  ttlMs = COMMUNITY_CACHE_TTL_MS,
  maxEntries = COMMUNITY_CACHE_MAX_ENTRIES,
} = {}) {
  return { entries: new Map(), inFlight: new Map(), ttlMs, maxEntries };
}

export class CommunityImportError extends Error {
  constructor(message, status = 400, { retryable = false, details } = {}) {
    super(message);
    this.name = "CommunityImportError";
    this.status = status;
    this.retryable = retryable;
    this.details = details;
  }
}

function isRetryableHttpStatus(status) {
  return status === 408 || status === 425 || status === 429 || status >= 500;
}

function waitForRetry(delayMs) {
  return new Promise((resolve) => setTimeout(resolve, delayMs));
}

async function retryCommunityOperation(operation, retryDelay, onRetry) {
  for (let retryCount = 0; ; retryCount += 1) {
    try {
      return await operation();
    } catch (error) {
      if (error && typeof error === "object") {
        error.attempts = retryCount + 1;
      }
      const retryable =
        !(error instanceof CommunityImportError) || error.retryable;
      if (!retryable || retryCount >= COMMUNITY_DOWNLOAD_RETRIES) throw error;
      const retryAfter = Number(error?.details?.retry_after);
      const delayMs = Number.isFinite(retryAfter) && retryAfter >= 0
        ? Math.min(30_000, retryAfter * 1000)
        : COMMUNITY_RETRY_BASE_DELAY_MS * (2 ** retryCount);
      try {
        onRetry({
          attempt: retryCount + 1,
          delayMs,
          error,
        });
      } catch {
        // Diagnostics must never break a firmware import.
      }
      await retryDelay(delayMs);
    }
  }
}

function upstreamResponseDetails(stage, response) {
  return {
    upstream_stage: stage,
    upstream_status: response.status,
    upstream_status_text: response.statusText,
    upstream_request_id: response.headers.get("x-request-id") || undefined,
    retry_after: response.headers.get("retry-after") || undefined,
  };
}

export function parseCommunityPlayUrl(value, { communityOrigin = COMMUNITY_ORIGIN } = {}) {
  const allowedOrigin = normalizeCommunityOrigin(communityOrigin);
  const allowedHost = allowedOrigin.replace(/^https:\/\//, "");
  if (typeof value !== "string" || !value.trim()) {
    throw new CommunityImportError("请输入 FoloToy 社区玩法链接");
  }
  if (value.length > 2048) {
    throw new CommunityImportError("社区玩法链接过长");
  }

  let url;
  try {
    url = new URL(value.trim());
  } catch {
    throw new CommunityImportError("社区玩法链接格式无效");
  }
  if (url.origin !== allowedOrigin || url.username || url.password) {
    throw new CommunityImportError(`仅支持 ${allowedHost} 的 HTTPS 链接`);
  }

  let segments;
  try {
    segments = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);
  } catch {
    throw new CommunityImportError("社区玩法链接格式无效");
  }
  if (segments[0] === "en" || segments[0] === "zh") segments = segments.slice(1);
  if (segments[0] !== "plays") {
    throw new CommunityImportError("请输入 FoloToy 社区的玩法详情链接");
  }

  if (segments[1] === "community") {
    if (
      segments.length < 3 ||
      segments.length > 4 ||
      !/^[1-9]\d*$/.test(segments[2]) ||
      (segments[3] && !/^[a-z0-9-]+$/.test(segments[3]))
    ) {
      throw new CommunityImportError("社区玩法详情链接格式无效");
    }
    return { kind: "id", value: segments[2] };
  }

  if (segments.length !== 2) {
    throw new CommunityImportError("请输入具体玩法的详情链接");
  }
  if (/^[1-9]\d*$/.test(segments[1])) {
    return { kind: "id", value: segments[1] };
  }
  if (/^[a-z0-9-]+$/.test(segments[1])) {
    return { kind: "slug", value: segments[1] };
  }
  throw new CommunityImportError("社区玩法详情链接格式无效");
}

async function readLimitedBody(response, limit) {
  const declaredLength = Number(response.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > limit) {
    throw new CommunityImportError("社区固件超过 ESP32-C3 的 8 MB Flash 容量", 422);
  }

  if (!response.body?.getReader) {
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.byteLength > limit) {
      throw new CommunityImportError("社区固件超过 ESP32-C3 的 8 MB Flash 容量", 422);
    }
    return bytes;
  }

  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > limit) {
      await reader.cancel();
      throw new CommunityImportError("社区固件超过 ESP32-C3 的 8 MB Flash 容量", 422);
    }
    chunks.push(Buffer.from(value));
  }
  return Buffer.concat(chunks, total);
}

async function readMetadata(response) {
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    // The public API should return JSON; use a stable local error if it does not.
  }
  if (!response.ok) {
    const message = response.status === 404
      ? "找不到这个社区玩法"
      : "FoloToy 社区暂时无法读取";
    throw new CommunityImportError(message, response.status === 404 ? 404 : 502, {
      details: upstreamResponseDetails("metadata", response),
    });
  }
  if (!payload || typeof payload !== "object") {
    throw new CommunityImportError("FoloToy 社区返回了无效数据", 502, {
      details: upstreamResponseDetails("metadata", response),
    });
  }
  return payload;
}

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

function resolveFirmwareRedirectUrl(
  response,
  baseUrl,
  { allowedOrigin, allowedCdnOrigins },
) {
  const location = response.headers.get("location");
  if (!location || !location.trim()) {
    throw new CommunityImportError("社区固件下载地址无效", 502, {
      retryable: false,
      details: upstreamResponseDetails("firmware_redirect", response),
    });
  }
  let redirectUrl;
  try {
    redirectUrl = new URL(location.trim(), baseUrl);
  } catch {
    throw new CommunityImportError("社区固件下载地址无效", 502, {
      retryable: false,
      details: upstreamResponseDetails("firmware_redirect", response),
    });
  }
  if (
    redirectUrl.protocol !== "https:" ||
    redirectUrl.username ||
    redirectUrl.password
  ) {
    throw new CommunityImportError("社区固件下载地址无效", 502, {
      retryable: false,
      details: {
        ...upstreamResponseDetails("firmware_redirect", response),
        redirect_origin: redirectUrl.origin,
      },
    });
  }
  const sameOriginDownload =
    redirectUrl.origin === allowedOrigin &&
    redirectUrl.pathname.startsWith("/api/download/");
  const allowedCdnDownload =
    allowedCdnOrigins.includes(redirectUrl.origin) &&
    redirectUrl.pathname.startsWith("/firmwares/");
  if (!sameOriginDownload && !allowedCdnDownload) {
    throw new CommunityImportError("社区固件下载地址无效", 502, {
      retryable: false,
      details: {
        ...upstreamResponseDetails("firmware_redirect", response),
        redirect_origin: redirectUrl.origin,
      },
    });
  }
  return redirectUrl;
}

export async function fetchCommunityFirmware(
  value,
  fetchImpl = fetch,
  {
    onRetry = () => {},
    retryDelay = waitForRetry,
    cache,
    communityOrigin = COMMUNITY_ORIGIN,
    firmwareCdnOrigins = DEFAULT_FIRMWARE_CDN_ORIGINS,
  } = {},
) {
  const allowedOrigin = normalizeCommunityOrigin(communityOrigin);
  const allowedCdnOrigins = normalizeFirmwareCdnOrigins(firmwareCdnOrigins);
  const preferEnglishTitle = allowedOrigin === "https://ai-passport.folotoy.com";
  const pickPlayTitle = (play) => String(
    (preferEnglishTitle
      ? (play.title?.en || play.title?.zh)
      : (play.title?.zh || play.title?.en)) ||
      play.slug ||
      "社区固件",
  );
  const reference = parseCommunityPlayUrl(value, { communityOrigin: allowedOrigin });
  const metadataPath = reference.kind === "id"
    ? `/api/plays/id/${encodeURIComponent(reference.value)}`
    : `/api/plays/${encodeURIComponent(reference.value)}`;
  const metadataResponse = await retryCommunityOperation(async () => {
    const response = await fetchImpl(`${allowedOrigin}${metadataPath}`, {
      headers: { accept: "application/json" },
      redirect: "error",
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok && isRetryableHttpStatus(response.status)) {
      throw new CommunityImportError(
        "FoloToy 社区暂时无法读取",
        502,
        {
          retryable: true,
          details: upstreamResponseDetails("metadata", response),
        },
      );
    }
    return response;
  }, retryDelay, onRetry);
  const payload = await readMetadata(metadataResponse);
  const play = payload?.play;
  const firmware = play?.firmware;

  if (!payload?.ok || !play || play.status !== "published") {
    throw new CommunityImportError("该社区玩法尚未发布", 422);
  }
  if (!firmware?.available) {
    throw new CommunityImportError("该社区玩法没有可下载固件", 422);
  }
  if (firmware.format !== "esp-merged-0x0") {
    throw new CommunityImportError("该玩法不是可直接运行的 Full Flash 镜像", 422);
  }
  if (
    !Number.isInteger(firmware.size) ||
    firmware.size <= 0 ||
    firmware.size > MAX_FIRMWARE_BYTES
  ) {
    throw new CommunityImportError("社区固件大小无效或超过 8 MB", 422);
  }
  if (!/^[a-f0-9]{64}$/i.test(firmware.sha256 || "")) {
    throw new CommunityImportError("社区固件缺少有效的 SHA-256", 422);
  }

  const downloadUrl = new URL(firmware.url || play.downloadUrl || "", allowedOrigin);
  if (
    downloadUrl.origin !== allowedOrigin ||
    !downloadUrl.pathname.startsWith("/api/download/")
  ) {
    throw new CommunityImportError("社区固件下载地址无效", 422);
  }

  const cacheKey = `${allowedOrigin}:${firmware.sha256.toLowerCase()}`;
  const cached = cache?.entries?.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    const title = pickPlayTitle(play);
    return { ...cached, slug: String(play.slug || reference.value), title };
  }
  if (cached) cache.entries.delete(cacheKey);

  const download = async () => retryCommunityOperation(async () => {
    let firmwareResponse = await fetchImpl(downloadUrl, {
      headers: {
        accept: "application/octet-stream",
        "x-ai-passport-download-purpose": "sync",
      },
      redirect: "manual",
      signal: AbortSignal.timeout(30_000),
    });
    if (REDIRECT_STATUSES.has(firmwareResponse.status)) {
      const redirectUrl = resolveFirmwareRedirectUrl(
        firmwareResponse,
        downloadUrl,
        { allowedOrigin, allowedCdnOrigins },
      );
      await firmwareResponse.body?.cancel?.().catch(() => {});
      firmwareResponse = await fetchImpl(redirectUrl, {
        headers: { accept: "application/octet-stream" },
        redirect: "error",
        signal: AbortSignal.timeout(30_000),
      });
    }
    if (!firmwareResponse.ok) {
      throw new CommunityImportError(
        "社区固件下载失败",
        502,
        {
          retryable: isRetryableHttpStatus(firmwareResponse.status),
          details: upstreamResponseDetails("firmware_download", firmwareResponse),
        },
      );
    }
    const downloadedBytes = await readLimitedBody(
      firmwareResponse,
      MAX_FIRMWARE_BYTES,
    );
    if (downloadedBytes.byteLength !== firmware.size) {
      throw new CommunityImportError(
        "社区固件大小与发布信息不一致",
        502,
        {
          retryable: true,
          details: {
            upstream_stage: "firmware_validation",
            expected_bytes: firmware.size,
            actual_bytes: downloadedBytes.byteLength,
          },
        },
      );
    }

    const downloadedSha256 = createHash("sha256")
      .update(downloadedBytes)
      .digest("hex");
    if (downloadedSha256 !== firmware.sha256.toLowerCase()) {
      throw new CommunityImportError(
        "社区固件 SHA-256 校验失败",
        502,
        {
          retryable: true,
          details: {
            upstream_stage: "firmware_validation",
            expected_sha256: firmware.sha256.toLowerCase(),
            actual_sha256: downloadedSha256,
          },
        },
      );
    }
    return { bytes: downloadedBytes, sha256: downloadedSha256 };
  }, retryDelay, onRetry);
  let downloadPromise = cache?.inFlight?.get(cacheKey);
  if (!downloadPromise) {
    downloadPromise = download();
    cache?.inFlight?.set(cacheKey, downloadPromise);
  }
  let result;
  try {
    result = await downloadPromise;
  } finally {
    if (cache?.inFlight?.get(cacheKey) === downloadPromise) {
      cache.inFlight.delete(cacheKey);
    }
  }
  const { bytes, sha256 } = result;
  if (cache) {
    cache.entries.set(cacheKey, {
      bytes,
      sha256,
      expiresAt: Date.now() + cache.ttlMs,
    });
    while (cache.entries.size > cache.maxEntries) {
      cache.entries.delete(cache.entries.keys().next().value);
    }
  }

  const title = pickPlayTitle(play);
  return {
    bytes,
    sha256,
    slug: String(play.slug || reference.value),
    title,
  };
}
