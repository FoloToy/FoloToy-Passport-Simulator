import { COMMUNITY_ORIGIN, normalizeCommunityOrigin } from "./firmware.js";

export const US_COMMUNITY_ORIGIN = "https://ai-passport.folotoy.com";

export function normalizeLocale(value, fallback = "zh") {
  const raw = String(value || "").trim().toLowerCase();
  if (raw === "en" || raw.startsWith("en-")) return "en";
  if (raw === "zh" || raw.startsWith("zh-")) return "zh";
  return fallback;
}

export function defaultLocaleForOrigin(communityOrigin = COMMUNITY_ORIGIN) {
  try {
    return normalizeCommunityOrigin(communityOrigin) === US_COMMUNITY_ORIGIN
      ? "en"
      : "zh";
  } catch {
    return "zh";
  }
}

export function defaultLocaleFromEnv(
  env = process.env,
  communityOrigin = COMMUNITY_ORIGIN,
) {
  const explicit = env?.EMULATOR_DEFAULT_LOCALE;
  if (explicit !== undefined && String(explicit).trim() !== "") {
    return normalizeLocale(explicit, defaultLocaleForOrigin(communityOrigin));
  }
  return defaultLocaleForOrigin(communityOrigin);
}

export function resolveLocale({ defaultLocale = "zh", search = "" } = {}) {
  const fallback = normalizeLocale(defaultLocale, "zh");
  try {
    const lang = new URLSearchParams(search).get("lang");
    if (lang) return normalizeLocale(lang, fallback);
  } catch {
    // Ignore malformed query strings and fall back to defaultLocale.
  }
  return fallback;
}

const EXACT_EN_TRANSLATIONS = Object.freeze({
  // runtime.js & qemu-worker.js progress stages/details
  "准备运行环境": "Preparing runtime",
  "等待运行时镜像": "Waiting for runtime image",
  "正在读取运行配置": "Loading runtime config",
  "定位 QEMU WASM 运行时": "Locating QEMU WASM runtime",
  "正在请求固件": "Requesting firmware",
  "正在准备虚拟设备": "Preparing virtual device",
  "加载 QEMU WASM 运行配置": "Loading QEMU WASM configuration",
  "固件下载完成": "Firmware downloaded",
  "正在下载固件": "Downloading firmware",
  "正在启动工作线程": "Starting worker thread",
  "创建隔离的模拟器运行环境": "Creating isolated emulator environment",
  "正在重启虚拟设备": "Restarting virtual device",
  "重置处理器与外设状态": "Resetting CPU and peripherals",
  "装载完成": "Loaded",
  "固件已启动": "Firmware started",
  "正在初始化 WebAssembly": "Initializing WebAssembly",
  "编译并载入 ESP32-C3 模拟核心": "Compiling and loading ESP32-C3 emulation core",
  "正在创建虚拟设备": "Creating virtual device",
  "初始化 ESP32-C3 处理器": "Initializing ESP32-C3 processor",
  "正在载入系统 ROM": "Loading system ROM",
  "配置启动模式与虚拟 Wi-Fi": "Configuring boot mode and virtual Wi-Fi",
  "正在刷写固件镜像": "Flashing firmware image",
  "写入虚拟 Flash": "Writing virtual Flash",
  "正在连接虚拟外设": "Connecting virtual peripherals",
  "启动显示、音频与网络桥接": "Starting display, audio, and network bridge",
  "正在启动固件": "Starting firmware",
  "等待模拟器进入运行状态": "Waiting for emulator to run",
  "正在重置处理器": "Resetting processor",
  "清理当前执行状态": "Clearing execution state",
  "正在恢复虚拟外设": "Restoring virtual peripherals",
  "重新连接按键、显示与音频": "Reconnecting buttons, display, and audio",
  "等待模拟器恢复运行": "Waiting for emulator to resume",
  // screen-capture / screen-recording / provisioning / firmware errors
  "当前浏览器不支持屏幕录制，请使用新版 Chrome、Edge 或 Safari":
    "Screen recording is not supported in this browser. Use a recent version of Chrome, Edge, or Safari.",
  "无法读取模拟器屏幕": "Unable to read simulator screen.",
  "没有录到画面，请稍候再停止录制": "No frames were recorded. Wait a moment before stopping.",
  "屏幕录制失败，请重新录制": "Screen recording failed. Please try again.",
  "无法生成屏幕截图": "Unable to capture screenshot.",
  "当前浏览器不支持复制图片到剪贴板": "This browser does not support copying images to the clipboard.",
  "此固件版本尚未适配模拟配网": "This firmware version does not support virtual Wi-Fi provisioning yet.",
  "模拟配网配置校验失败": "Virtual provisioning config verification failed.",
  "固件已有配置，不能覆盖": "Firmware already has a saved configuration and cannot be overwritten.",
  "URL 参数 play 必须是正整数玩法 ID": "The play URL parameter must be a positive integer ID.",
  "请选择 .bin 固件镜像": "Please select a .bin firmware image.",
  "固件文件为空": "Firmware file is empty.",
  "固件超过 ESP32-C3 的 8 MB Flash 容量": "Firmware exceeds the ESP32-C3 8 MB Flash limit.",
  "社区站点地址格式无效": "Invalid community site URL.",
  "社区站点地址必须是纯 HTTPS Origin": "Community site URL must be a plain HTTPS origin.",
  // community-import.mjs / server.mjs errors
  "请输入 FoloToy 社区玩法链接": "Please enter a FoloToy community app URL.",
  "社区玩法链接过长": "Community app URL is too long.",
  "社区玩法链接格式无效": "Invalid community app URL.",
  "请输入 FoloToy 社区的玩法详情链接": "Please enter a FoloToy community app detail URL.",
  "社区玩法详情链接格式无效": "Invalid community app detail URL.",
  "请输入具体玩法的详情链接": "Please enter a specific app detail URL.",
  "社区固件超过 ESP32-C3 的 8 MB Flash 容量": "Community firmware exceeds the ESP32-C3 8 MB Flash limit.",
  "找不到这个社区玩法": "Community app not found.",
  "FoloToy 社区暂时无法读取": "FoloToy community is temporarily unavailable.",
  "FoloToy 社区返回了无效数据": "FoloToy community returned invalid data.",
  "该社区玩法尚未发布": "This community app is not published yet.",
  "该社区玩法没有可下载固件": "This community app has no downloadable firmware.",
  "该玩法不是可直接运行的 Full Flash 镜像": "This app is not a runnable full-flash firmware image.",
  "社区固件大小无效或超过 8 MB": "Community firmware size is invalid or exceeds 8 MB.",
  "社区固件缺少有效的 SHA-256": "Community firmware is missing a valid SHA-256 checksum.",
  "社区固件下载地址无效": "Community firmware download URL is invalid.",
  "社区固件下载失败": "Failed to download community firmware.",
  "社区固件大小与发布信息不一致": "Downloaded firmware size does not match published metadata.",
  "社区固件 SHA-256 校验失败": "Downloaded firmware failed SHA-256 verification.",
  "请求内容过大": "Request body is too large.",
  "请求内容不是有效 JSON": "Request body is not valid JSON.",
  "FoloToy 社区请求超时": "FoloToy community request timed out.",
  "FoloToy 社区请求失败": "FoloToy community request failed.",
  "服务器内部错误": "Internal server error.",
  "社区固件": "Community Firmware",
  // Preset names
  "音乐钥匙扣": "Music Keychain",
  "答案之书": "Answer Book",
  "FoloToy 官方 Demo": "FoloToy Official Demo",
  "飞书日程助手": "Lark Calendar Assistant",
});

export function translateText(text, locale = "zh") {
  if (locale !== "en" || typeof text !== "string" || !text) return text;
  if (Object.hasOwn(EXACT_EN_TRANSLATIONS, text)) {
    return EXACT_EN_TRANSLATIONS[text];
  }
  const onlyHostMatch = text.match(/^仅支持 (\S+) 的 HTTPS 链接$/);
  if (onlyHostMatch) {
    return `Only HTTPS links from ${onlyHostMatch[1]} are supported.`;
  }
  const downloadedMatch = text.match(/^(.+) 已下载$/);
  if (downloadedMatch) {
    return `${downloadedMatch[1]} downloaded`;
  }
  const missingPresetMatch = text.match(/^默认固件不存在: (.+)$/);
  if (missingPresetMatch) {
    return `Default firmware not found: ${missingPresetMatch[1]}`;
  }
  return text;
}

const MESSAGES = Object.freeze({
  zh: {
    uartDropped: ({ count }) => `${count} 个旧字符已丢弃`,
    uartBuffer: () => "UART 缓冲区",
    uartResumeAria: () => "继续 UART 输出",
    uartPauseAria: () => "暂停 UART 输出",
    uartResumeTitle: () => "继续",
    uartPauseTitle: () => "暂停",
    fwDownloaded: () => "固件下载完成",
    fwDownloading: () => "正在下载固件",
    bytesDownloaded: ({ loaded }) => `${loaded} 已下载`,
    fwReadingLocal: () => "正在读取本地固件",
    fwReadLocalDone: () => "固件读取完成",
    fwReadLocalError: () => "无法读取本地固件",
    presetLoading: () => "加载中",
    presetCurrent: () => "当前",
    presetRun: () => "运行",
    stagePreparing: () => "准备运行环境",
    detailWaitingImage: () => "等待运行时镜像",
    fullscreenExit: () => "退出模拟器全屏",
    fullscreenEnter: () => "全屏显示模拟器",
    screenshotCopiedAria: () => "模拟器屏幕截图已复制到剪贴板",
    screenshotCopyAria: () => "截取模拟器屏幕并复制到剪贴板",
    screenshotCopyTitle: () => "复制屏幕截图",
    clipboardPermissionError: () => "无法访问剪贴板，请检查浏览器权限",
    screenshotCopyFailed: () => "屏幕截图复制失败，请重试",
    screenshotCopying: () => "正在复制屏幕截图",
    screenshotCopied: () => "屏幕截图已复制到剪贴板",
    recordingUnsupported: () => "当前浏览器不支持屏幕录制",
    recordingGenerating: () => "正在生成录屏视频",
    recordingStopDownload: () => "停止录屏并下载视频",
    recordingStartAria: () => "开始录制 AI Passport 屏幕",
    recordingSaving: () => "保存中",
    recordingStop: () => "停止",
    recordingLabel: () => "录屏",
    recordingGeneratingEllipsis: () => "正在生成录屏视频…",
    recordingActiveFeedback: () => "正在录制屏幕 · 点击停止并下载",
    recordingDoneFeedback: ({ size }) => `录屏已完成 · ${size}`,
    recordingDoneLog: () => "屏幕录制完成，可点击“下载视频”保存",
    recordingFailedFallback: () => "屏幕录制失败，请重试或使用新版浏览器",
    keyPressed: ({ key }) => `${key} 按下`,
    stageLoaded: () => "装载完成",
    detailStarted: ({ name }) => `${name} 已启动`,
    stateRunning: ({ name }) => `${name} 已运行`,
    presetFlashedRunning: ({ name }) => `${name} 已刷写并运行`,
    logAutoRunning: ({ name }) => `${name} 已自动运行`,
    stateLoading: ({ name }) => `正在加载 ${name}`,
    stagePreparingFw: () => "准备装载固件",
    stageRestarting: () => "正在重启虚拟设备",
    detailResetting: () => "重置处理器与外设状态",
    stateRestarting: () => "QEMU 重启中",
    micStatus: ({ frames, bytes, rate, channels, level }) =>
      `麦克风：采集 ${frames} 样本 · 写入固件缓冲区 ${bytes} 字节 · ${rate} Hz / ${channels} 声道 · 电平 ${level}%`,
    provCheckFailed: ({ message }) => `配网适配检查失败：${message}`,
    provReadFailed: () => "读取模拟配网配置失败",
    provWrittenLog: () => "已为小智写入模拟 Wi-Fi 配置，正在重启。此操作只修改本次模拟的虚拟 Flash。",
    provFailedLog: ({ message }) => `模拟配网失败：${message}`,
    netBlockedLog: ({ target }) => `网络请求已阻止：${target}`,
    blePausedState: () => "检测到 BLE，模拟器已暂停",
    bleOverlayTitle: () => "模拟器暂不支持蓝牙",
    bleOverlayDetail: () => "This Emulator Does Not Support BLE",
    blePresetFeedback: ({ name }) => `${name} 需要 BLE，已停止运行`,
    bleLog: ({ name }) => `${name} 使用了暂不支持的 BLE`,
    runtimeUnavailable: () => "运行时不可用",
    stageLoadFailed: () => "装载失败",
    presetLoadFailed: ({ detail }) => `加载失败：${detail}`,
    restartUnavailableLog: () => "无法硬重启：WASM runtime 未安装",
    audioEnabledLog: () => "扬声器输出已启用",
    audioEnableFailedLog: ({ message }) => `扬声器启用失败：${message}`,
    micEnableFailedLog: ({ message }) => `麦克风启用失败：${message}`,
    micGranted: () => "MIC 已授权",
    micGrant: () => "授权 MIC",
    micEnabledLog: () => "麦克风输入已启用",
    micDisabledLog: () => "麦克风输入已关闭",
    audioStatus: ({ bufferedMs, underruns, inputRate, inputFrames, outputFrames }) =>
      `声音缓冲 ${bufferedMs} ms · 缓冲中断 ${underruns} 次 · 采样 ${inputRate} Hz · 已接收 ${inputFrames} / 已播放 ${outputFrames}`,
    uartNotReadyLog: () => "UART 输入失败：运行时未就绪",
    confirmImportRun: () => "导入并运行",
    confirmChooseFw: () => "选择固件",
    runtimeConfigFailed: ({ status }) => `运行配置请求失败: ${status}`,
    localUploadClosedLog: ({ message }) => `本地固件入口保持关闭：${message}`,
    uploadLabelLocal: () => "上传固件",
    uploadLabelCommunity: () => "社区固件",
    dialogTitleLocal: () => "上传固件",
    dialogTitleCommunity: () => "加载社区固件",
    stateDownloadingPreset: ({ name }) => `正在下载 ${name}`,
    stageRequestingFw: () => "正在请求固件",
    presetLoadingName: ({ name }) => `正在加载 ${name}`,
    imageRequestFailed: ({ status }) => `镜像请求失败: ${status}`,
    stageValidatingFw: () => "正在校验固件",
    logLoadedFw: ({ name, size }) => `加载 ${name} (${size})`,
    presetLoadFailedName: ({ name, message }) => `${name} 加载失败：${message}`,
    importingButton: () => "正在导入…",
    stateReadingCommunity: () => "正在读取社区固件",
    stageConnectingCommunity: () => "正在连接 FoloToy 社区",
    detailRequestingPlayFw: () => "请求玩法固件",
    presetImportingCommunity: () => "正在导入社区固件",
    communityRequestFailed: ({ status }) => `社区固件请求失败: ${status}`,
    communityFirmwareFallback: () => "社区固件",
    logImportedFw: ({ name, size }) => `导入 ${name} (${size})`,
    communityImportFailed: ({ message }) => `社区固件导入失败：${message}`,
    localUploadDisallowed: () => "当前部署不允许加载本地固件",
    stateReadingLocal: ({ name }) => `正在读取 ${name}`,
    stageValidatingLocal: () => "正在校验本地固件",
    presetLoadingLocal: ({ name }) => `正在加载本地固件 ${name}`,
    localLoadFailed: ({ message }) => `本地固件加载失败：${message}`,
    stateWaitingRuntime: () => "等待运行时",
    stateWaitingWasm: () => "等待 WASM QEMU",
    stageRuntimeNotReady: () => "运行时未就绪",
    detailCheckManifest: () => "请检查 /public/wasm/manifest.json",
    debugSourceBuiltin: () => "内置固件",
    debugSampleUpdated: ({ time }) => `采样于 ${time}`,
    debugSamplePaused: () => "已暂停",
    inspectorOpenAria: () => "打开 Debug 检查器",
    inspectorCloseAria: () => "关闭 Debug 检查器",
    speakerLabel: () => "声音",
  },
  en: {
    uartDropped: ({ count }) => `${count} older chars dropped`,
    uartBuffer: () => "UART buffer",
    uartResumeAria: () => "Resume UART output",
    uartPauseAria: () => "Pause UART output",
    uartResumeTitle: () => "Resume",
    uartPauseTitle: () => "Pause",
    fwDownloaded: () => "Firmware downloaded",
    fwDownloading: () => "Downloading firmware",
    bytesDownloaded: ({ loaded }) => `${loaded} downloaded`,
    fwReadingLocal: () => "Reading local firmware",
    fwReadLocalDone: () => "Firmware loaded",
    fwReadLocalError: () => "Unable to read local firmware",
    presetLoading: () => "Loading",
    presetCurrent: () => "Active",
    presetRun: () => "Run",
    stagePreparing: () => "Preparing runtime",
    detailWaitingImage: () => "Waiting for runtime image",
    fullscreenExit: () => "Exit fullscreen",
    fullscreenEnter: () => "Enter fullscreen",
    screenshotCopiedAria: () => "Simulator screenshot copied to clipboard",
    screenshotCopyAria: () => "Capture simulator screen and copy to clipboard",
    screenshotCopyTitle: () => "Copy screenshot",
    clipboardPermissionError: () => "Cannot access clipboard. Please check browser permissions.",
    screenshotCopyFailed: () => "Failed to copy screenshot. Please try again.",
    screenshotCopying: () => "Copying screenshot",
    screenshotCopied: () => "Screenshot copied to clipboard",
    recordingUnsupported: () => "Screen recording is not supported in this browser",
    recordingGenerating: () => "Generating recording",
    recordingStopDownload: () => "Stop recording and download video",
    recordingStartAria: () => "Start recording AI Passport screen",
    recordingSaving: () => "Saving",
    recordingStop: () => "Stop",
    recordingLabel: () => "Record",
    recordingGeneratingEllipsis: () => "Generating recording…",
    recordingActiveFeedback: () => "Recording screen · Click Stop to download",
    recordingDoneFeedback: ({ size }) => `Recording ready · ${size}`,
    recordingDoneLog: () => "Recording finished. Click \"Download video\" to save.",
    recordingFailedFallback: () => "Screen recording failed. Try again or use a newer browser.",
    keyPressed: ({ key }) => `${key} pressed`,
    stageLoaded: () => "Loaded",
    detailStarted: ({ name }) => `${name} started`,
    stateRunning: ({ name }) => `${name} running`,
    presetFlashedRunning: ({ name }) => `${name} flashed and running`,
    logAutoRunning: ({ name }) => `${name} started automatically`,
    stateLoading: ({ name }) => `Loading ${name}`,
    stagePreparingFw: () => "Preparing firmware",
    stageRestarting: () => "Restarting virtual device",
    detailResetting: () => "Resetting CPU and peripherals",
    stateRestarting: () => "QEMU restarting",
    micStatus: ({ frames, bytes, rate, channels, level }) =>
      `Mic: ${frames} samples captured · ${bytes} B written · ${rate} Hz / ${channels} ch · level ${level}%`,
    provCheckFailed: ({ message }) => `Provisioning check failed: ${message}`,
    provReadFailed: () => "Failed to load virtual provisioning config",
    provWrittenLog: () => "Virtual Wi-Fi config written for XiaoZhi; restarting. Only virtual Flash is modified.",
    provFailedLog: ({ message }) => `Virtual provisioning failed: ${message}`,
    netBlockedLog: ({ target }) => `Network request blocked: ${target}`,
    blePausedState: () => "BLE detected; simulator paused",
    bleOverlayTitle: () => "Bluetooth (BLE) Not Supported",
    bleOverlayDetail: () => "This Emulator Does Not Support BLE",
    blePresetFeedback: ({ name }) => `${name} requires BLE and has stopped`,
    bleLog: ({ name }) => `${name} uses unsupported BLE`,
    runtimeUnavailable: () => "Runtime unavailable",
    stageLoadFailed: () => "Load failed",
    presetLoadFailed: ({ detail }) => `Load failed: ${detail}`,
    restartUnavailableLog: () => "Cannot hard restart: WASM runtime not ready",
    audioEnabledLog: () => "Speaker output enabled",
    audioEnableFailedLog: ({ message }) => `Failed to enable speaker: ${message}`,
    micEnableFailedLog: ({ message }) => `Failed to enable microphone: ${message}`,
    micGranted: () => "Mic On",
    micGrant: () => "Enable Mic",
    micEnabledLog: () => "Microphone input enabled",
    micDisabledLog: () => "Microphone input disabled",
    audioStatus: ({ bufferedMs, underruns, inputRate, inputFrames, outputFrames }) =>
      `Audio buffer ${bufferedMs} ms · ${underruns} underruns · ${inputRate} Hz · rx ${inputFrames} / played ${outputFrames}`,
    uartNotReadyLog: () => "UART input failed: runtime not ready",
    confirmImportRun: () => "Import & Run",
    confirmChooseFw: () => "Choose Firmware",
    runtimeConfigFailed: ({ status }) => `Runtime config request failed: ${status}`,
    localUploadClosedLog: ({ message }) => `Local firmware upload remains disabled: ${message}`,
    uploadLabelLocal: () => "Load Firmware",
    uploadLabelCommunity: () => "Community App",
    dialogTitleLocal: () => "Load Firmware",
    dialogTitleCommunity: () => "Load Community App",
    stateDownloadingPreset: ({ name }) => `Downloading ${name}`,
    stageRequestingFw: () => "Requesting firmware",
    presetLoadingName: ({ name }) => `Loading ${name}`,
    imageRequestFailed: ({ status }) => `Firmware request failed: ${status}`,
    stageValidatingFw: () => "Verifying firmware",
    logLoadedFw: ({ name, size }) => `Loaded ${name} (${size})`,
    presetLoadFailedName: ({ name, message }) => `Failed to load ${name}: ${message}`,
    importingButton: () => "Importing…",
    stateReadingCommunity: () => "Fetching community firmware",
    stageConnectingCommunity: () => "Connecting to FoloToy Community",
    detailRequestingPlayFw: () => "Requesting app firmware",
    presetImportingCommunity: () => "Importing community firmware",
    communityRequestFailed: ({ status }) => `Community firmware request failed: ${status}`,
    communityFirmwareFallback: () => "Community Firmware",
    logImportedFw: ({ name, size }) => `Imported ${name} (${size})`,
    communityImportFailed: ({ message }) => `Community import failed: ${message}`,
    localUploadDisallowed: () => "Local firmware upload is disabled on this deployment.",
    stateReadingLocal: ({ name }) => `Reading ${name}`,
    stageValidatingLocal: () => "Verifying local firmware",
    presetLoadingLocal: ({ name }) => `Loading local firmware ${name}`,
    localLoadFailed: ({ message }) => `Local firmware load failed: ${message}`,
    stateWaitingRuntime: () => "Waiting for runtime",
    stateWaitingWasm: () => "Waiting for WASM QEMU",
    stageRuntimeNotReady: () => "Runtime not ready",
    detailCheckManifest: () => "Please check /public/wasm/manifest.json",
    debugSourceBuiltin: () => "Built-in firmware",
    debugSampleUpdated: ({ time }) => `Sampled at ${time}`,
    debugSamplePaused: () => "Paused",
    inspectorOpenAria: () => "Open Debug Inspector",
    inspectorCloseAria: () => "Close Debug Inspector",
    speakerLabel: () => "Sound",
  },
});

export function t(locale, key, params = {}) {
  const dict = MESSAGES[normalizeLocale(locale, "zh")] || MESSAGES.zh;
  const entry = dict[key] || MESSAGES.zh[key];
  return typeof entry === "function" ? entry(params) : String(key);
}

const HTML_REPLACEMENTS_EN = [
  ['<html lang="zh-CN">', '<html lang="en">'],
  ['aria-label="在 GitHub 查看源码" title="在 GitHub 查看源码"', 'aria-label="View source on GitHub" title="View source on GitHub"'],
  ['<span id="runtime-state">等待运行时</span>', '<span id="runtime-state">Waiting for runtime</span>'],
  ['title="启用扬声器输出">声音</button>', 'title="Enable speaker output">Sound</button>'],
  ['title="授权麦克风输入">授权 MIC</button>', 'title="Enable microphone input">Enable Mic</button>'],
  ['title="为小智写入模拟 Wi-Fi 配置并重启；刷新页面后可恢复原始固件">连接模拟 Wi-Fi</button>', 'title="Write virtual Wi-Fi settings for XiaoZhi and restart; reload to restore original firmware">Virtual Wi-Fi</button>'],
  ['aria-label="打开 Debug 检查器" title="Debug 检查器"', 'aria-label="Open Debug Inspector" title="Debug Inspector"'],
  ['<span class="upload-label">加载固件</span>', '<span class="upload-label">Load Firmware</span>'],
  ['aria-label="选择固件文件"', 'aria-label="Choose firmware file"'],
  ['<button id="restart-runtime" class="restart" type="button">硬重启</button>', '<button id="restart-runtime" class="restart" type="button">Restart</button>'],
  ['<h2 id="try-panel-title">尝试一下</h2>', '<h2 id="try-panel-title">Try a Demo</h2>'],
  ['data-firmware-name="音乐钥匙扣"', 'data-firmware-name="Music Keychain"'],
  ['<strong>音乐钥匙扣</strong>', '<strong>Music Keychain</strong>'],
  ['<small>语音互动 · 8.00 MB</small>', '<small>Voice chat · 8.00 MB</small>'],
  ['data-firmware-name="答案之书"', 'data-firmware-name="Answer Book"'],
  ['<strong>答案之书</strong>', '<strong>Answer Book</strong>'],
  ['<small>随机回答 · 2.76 MB</small>', '<small>Random answers · 2.76 MB</small>'],
  ['data-firmware-name="FoloToy 官方 Demo"', 'data-firmware-name="FoloToy Official Demo"'],
  ['<strong>FoloToy 官方 Demo</strong>', '<strong>FoloToy Official Demo</strong>'],
  ['<small>当前默认 · 1.51 MB</small>', '<small>Default · 1.51 MB</small>'],
  ['<span class="preset-state">当前</span>', '<span class="preset-state">Active</span>'],
  ['data-firmware-name="飞书日程助手"', 'data-firmware-name="Lark Calendar Assistant"'],
  ['<strong>飞书日程助手</strong>', '<strong>Lark Calendar Assistant</strong>'],
  ['<small>日程与待办 · 2.19 MB</small>', '<small>Schedule &amp; tasks · 2.19 MB</small>'],
  ['<span class="preset-state">运行</span>', '<span class="preset-state">Run</span>'],
  ['选择镜像后将自动刷写并运行', 'Select an image to flash and run automatically'],
  ['aria-label="截取模拟器屏幕并复制到剪贴板"', 'aria-label="Capture simulator screen and copy to clipboard"'],
  ['title="复制屏幕截图"', 'title="Copy screenshot"'],
  ['aria-label="开始录制 AI Passport 屏幕" title="开始录制 AI Passport 屏幕"', 'aria-label="Start recording AI Passport screen" title="Start recording AI Passport screen"'],
  ['<span id="recording-label">录屏</span>', '<span id="recording-label">Record</span>'],
  ['aria-label="全屏显示模拟器"', 'aria-label="Enter fullscreen"'],
  ['title="全屏显示模拟器"', 'title="Enter fullscreen"'],
  ['<a id="recording-download" download hidden>下载视频</a>', '<a id="recording-download" download hidden>Download video</a>'],
  ['aria-label="固件装载进度"', 'aria-label="Firmware loading progress"'],
  ['<span id="loading-stage">准备运行环境</span>', '<span id="loading-stage">Preparing runtime</span>'],
  ['<small id="loading-detail">等待运行时镜像</small>', '<small id="loading-detail">Waiting for runtime image</small>'],
  ['aria-label="运行时检查器"', 'aria-label="Runtime Inspector"'],
  ['<strong>运行时检查器</strong>', '<strong>Runtime Inspector</strong>'],
  ['<small id="debug-source">内置固件</small>', '<small id="debug-source">Built-in firmware</small>'],
  ['aria-label="关闭检查器" title="关闭"', 'aria-label="Close inspector" title="Close"'],
  ['aria-label="检查器视图"', 'aria-label="Inspector views"'],
  ['<span id="debug-sample-state">等待采样</span>', '<span id="debug-sample-state">Waiting for sample</span>'],
  ['<p id="audio-status" class="muted">声音诊断：等待播放</p>', '<p id="audio-status" class="muted">Audio diagnostics: waiting for playback</p>'],
  ['<p id="microphone-status" class="muted">麦克风：等待授权与固件录音</p>', '<p id="microphone-status" class="muted">Microphone: waiting for permission and firmware capture</p>'],
  ['<span>自动滚动</span>', '<span>Auto-scroll</span>'],
  ['aria-label="暂停 UART 输出" title="暂停"', 'aria-label="Pause UART output" title="Pause"'],
  ['<button id="uart-clear" class="uart-clear" type="button">清空</button>', '<button id="uart-clear" class="uart-clear" type="button">Clear</button>'],
  ['aria-label="UART 输出"', 'aria-label="UART output"'],
  ['<strong>等待 UART 输出</strong>', '<strong>Waiting for UART output</strong>'],
  ['<span>固件日志将在这里显示</span>', '<span>Firmware logs will appear here</span>'],
  ['aria-label="UART 输入" placeholder="输入命令"', 'aria-label="UART input" placeholder="Enter command"'],
  ['<button type="submit">发送</button>', '<button type="submit">Send</button>'],
  ['<strong>等待固件联网</strong>', '<strong>Waiting for network activity</strong>'],
  ['<span>TCP、UDP 与 DNS 流量将在这里显示</span>', '<span>TCP, UDP, and DNS traffic will appear here</span>'],
  ['<h2 id="simulator-notice-title">此模拟器仅供娱乐体验使用，非硬件真实完整模拟</h2>', '<h2 id="simulator-notice-title">For preview &amp; fun only — not a full hardware simulation</h2>'],
  ['aria-label="硬件兼容情况"', 'aria-label="Hardware compatibility"'],
  ['<dt>屏幕显示</dt>', '<dt>Display</dt>'],
  ['<dt>音频</dt>', '<dt>Audio</dt>'],
  ['<dt>按键</dt>', '<dt>Buttons</dt>'],
  ['<dd class="is-supported">兼容</dd>', '<dd class="is-supported">Supported</dd>'],
  ['<dd class="is-virtual">虚拟网络</dd>', '<dd class="is-virtual">Virtual bridge</dd>'],
  ['<dd class="is-unsupported">不支持</dd>', '<dd class="is-unsupported">Not supported</dd>'],
  ['音频、时序、功耗、无线和模拟信号的表现均可能与实机不同，发布固件前请在真实设备上复测。', 'Audio, timing, power, wireless, and analog behavior may differ from physical hardware. Always test on a real device before publishing firmware.'],
  ['>查看硬件文档</a>', '>Hardware Docs</a>'],
  ['我知道了', 'Got it'],
  ['<h2 id="firmware-guidance-title">加载固件</h2>', '<h2 id="firmware-guidance-title">Load Firmware</h2>'],
  ['aria-label="关闭" title="关闭"', 'aria-label="Close" title="Close"'],
  ['aria-label="固件来源"', 'aria-label="Firmware source"'],
  ['>本地文件</button>', '>Local File</button>'],
  ['>社区链接</button>', '>Community Link</button>'],
  ['请选择从 0x0 写入的完整固件，最大 8 MB。', 'Select a full-flash firmware binary starting at 0x0 (max 8 MB).'],
  ['<span>FoloToy 社区玩法 URL</span>', '<span>FoloToy Community App URL</span>'],
  ['<button class="dialog-cancel" type="submit">取消</button>', '<button class="dialog-cancel" type="submit">Cancel</button>'],
  ['导入并运行', 'Import &amp; Run'],
];

export function localizeHtml(html, locale = "zh", communityOrigin = COMMUNITY_ORIGIN) {
  let out = String(html);
  const origin = normalizeCommunityOrigin(communityOrigin);
  if (origin !== COMMUNITY_ORIGIN) {
    out = out.replaceAll(`${COMMUNITY_ORIGIN}/plays/71/`, `${origin}/plays/71/`);
  }
  if (normalizeLocale(locale, "zh") !== "en") return out;
  for (const [zh, en] of HTML_REPLACEMENTS_EN) {
    out = out.replaceAll(zh, en);
  }
  return out;
}
