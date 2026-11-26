// EXPLOITER8 player: the only EmulatorJS integration. Uses documented EJS_* globals + loader.js.
(() => {
  "use strict";
  const C = window.EXPLOITER8_CONFIG, $ = (id) => document.getElementById(id), P = new URLSearchParams(location.search);
  const ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/, FILE_RE = /^[A-Za-z0-9][A-Za-z0-9 ._()\-]*\.(z64|n64|v64)$/i, IMG_RE = /^[\w ./()\-]+\.(png|jpe?g|webp)$/i;
  const MAGIC = { "80371240": "z64 (big-endian)", "37804012": "v64 (byte-swapped)", "40123780": "n64 (little-endian)" };
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };
  let game = null, local = null, started = false, loading = false, needsReload = false, timer = 0;

  const say = (t, bad) => { $("status").textContent = t; $("status").className = bad ? "bad" : ""; };
  const fail = (t) => { loading = false; needsReload = true; clearTimeout(timer); say(t, true); $("playBtn").disabled = false; $("playBtn").textContent = "↻ Try again"; };
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 2147483646) + 1; }; // stable numeric EJS_gameID
  const coreId = () => { const v = store.get("ex8.core", "auto"); return C.cores.some((c) => c.id === v) ? v : "auto"; };
  const coreDef = () => C.cores.find((c) => c.id === coreId());
  const showCore = () => { $("coreLbl").textContent = "Core: " + coreDef().label; $("coreSel").value = coreId(); };
  const setCover = (url) => { if (typeof url === "string" && IMG_RE.test(url) && !url.includes("..")) $("cover").style.backgroundImage = 'url("' + encodeURI(url) + '"),linear-gradient(135deg,#163832,#235347)'; };
  const setTitle = (t) => { $("gtitle").textContent = t; $("ttl").textContent = t; document.title = t + " · EXPLOITER8 ARCADE"; };

  $("coreSel").onchange = (e) => {
    const prev = coreId(); store.set("ex8.core", e.target.value);
    if (started && !confirm("Changing the core restarts the game. Progress since your last save is lost (use Save State first). Continue?")) { store.set("ex8.core", prev); showCore(); return; }
    if (started) location.reload(); else showCore();
  };

  async function init() {
    showCore();
    if (P.get("local") === "1") return initLocal();
    const id = P.get("game");
    if (!id || !ID_RE.test(id)) return say("Game not found. Go back to the Arcade and pick a game.", true);
    try {
      const r = await fetch("games.json", { cache: "no-store" });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const list = await r.json();
      game = (Array.isArray(list) ? list : []).find((g) => g && g.id === id && FILE_RE.test(g.file || ""));
    } catch (e) { return say("Could not read games.json (" + e.message + "). Open the site through a web server.", true); }
    if (!game) return say("Game not found in games.json.", true);
    setTitle(game.title || game.id); setCover(game.cover);
    $("playBtn").disabled = false; say("Ready. Press Play to load the emulator.");
  }

  function initLocal() {
    setTitle("Local ROM"); $("drop").hidden = false;
    say("Choose a .z64, .n64 or .v64 file. It is read inside your browser and never uploaded.");
    $("romFile").onchange = (e) => e.target.files[0] && pick(e.target.files[0]);
    $("ovl").addEventListener("dragover", (e) => { e.preventDefault(); $("drop").classList.add("over"); });
    $("ovl").addEventListener("dragleave", () => $("drop").classList.remove("over"));
    $("ovl").addEventListener("drop", (e) => { e.preventDefault(); $("drop").classList.remove("over"); if (!started && !loading && e.dataTransfer.files[0]) pick(e.dataTransfer.files[0]); });
  }

  async function pick(f) {
    $("playBtn").disabled = true; local = null;
    if (!/\.(z64|n64|v64)$/i.test(f.name)) return say("Unsupported file type. Use .z64, .n64 or .v64.", true);
    if (f.size < 1024 || f.size > C.maxRomBytes) return say("That file size is not valid for an N64 ROM (maximum 64 MB).", true);
    const key = [...new Uint8Array(await f.slice(0, 4).arrayBuffer())].map((b) => b.toString(16).padStart(2, "0")).join("");
    if (!MAGIC[key]) return say("This file does not have an N64 ROM header, so it was not loaded.", true);
    local = f; setTitle(f.name.replace(/\.[^.]+$/, ""));
    say(f.name + " · " + MAGIC[key] + " · " + (f.size / 1048576).toFixed(1) + " MB. Press Play."); $("playBtn").disabled = false;
  }

  function start() {
    if (needsReload) return location.reload();
    if (loading || started || window.EJS_emulator) return; // never create a second emulator instance
    const src = local || (game && "games/" + encodeURIComponent(game.file));
    if (!src) return;
    loading = true; $("playBtn").disabled = true; say("Loading emulator…");
    window.EJS_player = "#game";
    window.EJS_core = coreDef().ejsCore;
    window.EJS_gameUrl = src; // URL string (library) or File object (local ROM, stays in the browser)
    window.EJS_gameName = local ? local.name.replace(/\.[^.]+$/, "") : (game.title || game.id);
    window.EJS_gameID = hash(local ? "local:" + local.name + ":" + local.size : "lib:" + game.id);
    window.EJS_pathtodata = C.emulatorDataPath;
    window.EJS_language = C.language;
    window.EJS_volume = C.defaultVolume;
    window.EJS_color = C.themeColor;
    window.EJS_backgroundColor = C.backgroundColor;
    window.EJS_startOnLoaded = !IOS; // iOS needs EmulatorJS's own Play tap for audio
    window.EJS_Buttons = { netplay: false }; // netplay is not enabled in EmulatorJS stable
    window.EJS_ready = () => {
      clearTimeout(timer);
      say(window.EJS_startOnLoaded ? "Emulator ready. Starting…" : "Emulator ready. Tap Play on the screen.");
      try { window.EJS_emulator.on("exit", onExit); } catch {}
    };
    window.EJS_onGameStart = onStart;
    const s = document.createElement("script");
    s.src = C.emulatorDataPath + "loader.js"; s.async = true;
    s.onerror = () => fail("Could not load EmulatorJS from " + C.emulatorDataPath + ". Check your connection or emulatorDataPath in config.js.");
    document.body.appendChild(s);
    timer = setTimeout(() => { if (!started) fail("The emulator is taking too long to load. Check your connection and try again."); }, C.loadTimeoutMs);
  }

  function onStart() {
    started = true; loading = false; clearTimeout(timer); $("ovl").classList.add("hide");
    if (game) { const r = store.get("ex8.recent", {}); r[game.id] = Date.now(); store.set("ex8.recent", r); }
  }
  function onExit() {
    started = false; needsReload = true; $("ovl").classList.remove("hide");
    $("playBtn").disabled = false; $("playBtn").textContent = "↻ Restart"; say("Emulator stopped.");
  }

  $("playBtn").onclick = start;
  $("helpBtn").onclick = () => $("help").showModal();
  const stage = $("stage");
  if (document.fullscreenEnabled && stage.requestFullscreen) {
    $("fs").onclick = () => document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen().catch(() => say("The browser blocked fullscreen.", true));
  } else $("fs").hidden = true;
  addEventListener("gamepadconnected", (e) => { $("pad").textContent = "Controller: " + e.gamepad.id.slice(0, 30); });
  addEventListener("gamepaddisconnected", () => { $("pad").textContent = "No controller detected"; });
  init();
})();
