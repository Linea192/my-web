// EXPLOITER8: central EmulatorJS configuration (official stable release).
window.EXPLOITER8_CONFIG = {
  // Must end with "/". To self-host later, download the EmulatorJS "data" folder, put it next to
  // this file (e.g. "emulatorjs/data/") and set this to that path.
  emulatorDataPath: "https://cdn.emulatorjs.org/stable/data/",
  // EmulatorJS core ids come from its documented n64 list: mupen64plus_next, parallel_n64.
  // "n64" lets EmulatorJS pick (Mupen64Plus Next by default; Parallel-N64 on iOS).
  cores: [
    { id: "auto", label: "Automatic / Recommended", ejsCore: "n64" },
    { id: "mupen64plus_next", label: "Mupen64Plus Next", ejsCore: "mupen64plus_next" },
    { id: "parallel_n64", label: "Parallel-N64", ejsCore: "parallel_n64" }
  ],
  language: "en-US",
  defaultVolume: 0.75,        // 0 to 1
  themeColor: "#8EB69B",      // EJS_color
  backgroundColor: "#051F20", // EJS_backgroundColor
  loadTimeoutMs: 60000,
  maxRomBytes: 64 * 1024 * 1024
};
