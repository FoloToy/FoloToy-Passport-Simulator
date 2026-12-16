import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";

import { createAppServer } from "../server.mjs";
import {
  defaultLocaleForOrigin,
  localizeHtml,
  resolveLocale,
  translateText,
} from "../public/i18n.js";

test("derives English default locale for the overseas origin and Chinese for China", () => {
  assert.equal(defaultLocaleForOrigin("https://ai-passport.folotoy.com"), "en");
  assert.equal(defaultLocaleForOrigin("https://ai-passport.folotoy.cn"), "zh");
  assert.equal(resolveLocale({ defaultLocale: "en", search: "" }), "en");
  assert.equal(resolveLocale({ defaultLocale: "en", search: "?lang=zh" }), "zh");
  assert.equal(resolveLocale({ defaultLocale: "zh", search: "?lang=en" }), "en");
});

test("US deployment serves fully localized English HTML with zero Chinese characters", async (t) => {
  const server = createAppServer({
    allowLocalFirmwareUpload: true,
    env: { EMULATOR_COMMUNITY_ORIGIN: "https://ai-passport.folotoy.com" },
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const base = `http://127.0.0.1:${server.address().port}`;

  const enRes = await fetch(`${base}/`);
  assert.equal(enRes.status, 200);
  const enHtml = await enRes.text();
  assert.match(enHtml, /<html lang="en">/);
  assert.match(enHtml, /Try a Demo/);
  assert.match(enHtml, /FoloToy Official Demo/);
  assert.match(enHtml, /placeholder="https:\/\/ai-passport\.folotoy\.com\/plays\/71\/"/);
  assert.match(enHtml, /For preview &amp; fun only/);
  assert.match(enHtml, /Got it/);
  assert.doesNotMatch(enHtml, /[\u4e00-\u9fff]/u, "US English HTML must contain no leftover Chinese characters");

  // Explicit ?lang=zh still works on US when requested.
  const zhRes = await fetch(`${base}/?lang=zh`);
  assert.equal(zhRes.status, 200);
  const zhHtml = await zhRes.text();
  assert.match(zhHtml, /<html lang="zh-CN">/);
  assert.match(zhHtml, /尝试一下/);
  assert.match(zhHtml, /placeholder="https:\/\/ai-passport\.folotoy\.com\/plays\/71\/"/);
});

test("US deployment returns English API error messages for invalid community URLs", async (t) => {
  const server = createAppServer({
    allowLocalFirmwareUpload: true,
    env: { EMULATOR_COMMUNITY_ORIGIN: "https://ai-passport.folotoy.com" },
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const res = await fetch(`http://127.0.0.1:${server.address().port}/api/community-firmware`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ url: "https://ai-passport.folotoy.cn/plays/71/" }),
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.error, "Only HTTPS links from ai-passport.folotoy.com are supported.");
});

test("translates dynamic runtime and worker progress messages to English", () => {
  assert.equal(translateText("正在初始化 WebAssembly", "en"), "Initializing WebAssembly");
  assert.equal(translateText("1.20 MB 已下载", "en"), "1.20 MB downloaded");
  assert.equal(translateText("正在初始化 WebAssembly", "zh"), "正在初始化 WebAssembly");
  assert.match(localizeHtml('<html lang="zh-CN"><span class="upload-label">加载固件</span>', "en"), /Load Firmware/);
});
