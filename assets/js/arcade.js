// EXPLOITER8 ARCADE: game library (reads games.json; never loads EmulatorJS).
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s), grid = $("#arc-grid");
  if (!grid) return;
  const ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/, FILE_RE = /^[A-Za-z0-9][A-Za-z0-9 ._()\-]*\.(z64|n64|v64)$/i, IMG_RE = /^[\w ./()\-]+\.(png|jpe?g|webp)$/i;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };
  let games = [], favs = new Set(store.get("ex8.favs", [])), recent = store.get("ex8.recent", {});
  const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };
  const hue = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };

  async function load() {
    try {
      const r = await fetch("games.json", { cache: "no-store" });
      if (!r.ok) throw new Error(r.status);
      const list = await r.json(), seen = new Set();
      games = (Array.isArray(list) ? list : []).filter((g) => g && ID_RE.test(g.id) && FILE_RE.test(g.file || "") && !seen.has(g.id) && seen.add(g.id));
    } catch { games = []; }
    games.forEach((g, i) => (g._i = i));
    const genres = [...new Set(games.map((g) => g.genre).filter(Boolean))].sort();
    const f = $("#arc-filter");
    genres.forEach((x) => f.append(new Option("Genre: " + x, "g:" + x)));
    if (games.some((g) => g.players >= 2)) f.append(new Option("Multiplayer-capable", "mp"));
    draw();
  }

  function draw() {
    const q = $("#arc-q").value.trim().toLowerCase(), f = $("#arc-filter").value, s = $("#arc-sort").value;
    const list = games.filter((g) => {
      const hay = [g.title, g.file, g.category, g.genre, ...(g.tags || [])].join(" ").toLowerCase();
      if (q && !hay.includes(q)) return false;
      if (f === "fav") return favs.has(g.id);
      if (f === "recent") return !!recent[g.id];
      if (f === "mp") return g.players >= 2;
      if (f.startsWith("g:")) return g.genre === f.slice(2);
      return true;
    });
    const t = (g) => g.title || g.id;
    list.sort((a, b) => s === "added" ? ((b.added || "").localeCompare(a.added || "") || b._i - a._i)
      : s === "played" ? (recent[b.id] || 0) - (recent[a.id] || 0)
      : s === "favs" ? (favs.has(b.id) - favs.has(a.id)) || t(a).localeCompare(t(b))
      : t(a).localeCompare(t(b)));
    grid.replaceChildren(...list.map(card));
    const empty = $("#arc-empty");
    empty.replaceChildren();
    if (!list.length) {
      const d = el("div", "gempty");
      if (!games.length) {
        d.append(el("strong", "", "No games in your library yet."), document.createElement("br"),
          "Copy your N64 files (.z64, .n64 or .v64) into the ", el("code", "", "games"), " folder, run ",
          el("code", "", "python3 scripts/generate-game-manifest.py"), " and refresh. Or use “Load local ROM” above.");
      } else d.textContent = "No games match your search or filter.";
      empty.append(d);
    }
  }

  function card(g) {
    const a = el("article", "gcard"), title = g.title || g.id;
    const cover = el("div", "gcover");
    const grad = "linear-gradient(135deg,hsl(" + hue(title) + " 30% 18%),hsl(" + ((hue(title) + 40) % 360) + " 35% 32%))";
    if (typeof g.cover === "string" && IMG_RE.test(g.cover) && !g.cover.includes("..")) cover.style.background = 'url("' + encodeURI(g.cover) + '") center/cover,' + grad;
    else { cover.style.background = grad; cover.textContent = title[0].toUpperCase(); }
    const fav = el("button", "gfav", "★");
    fav.type = "button"; fav.setAttribute("aria-label", "Favorite " + title); fav.setAttribute("aria-pressed", favs.has(g.id));
    fav.onclick = () => { favs.has(g.id) ? favs.delete(g.id) : favs.add(g.id); store.set("ex8.favs", [...favs]); draw(); };
    const body = el("div", "gbody"), meta = el("div", "gmeta");
    [g.genre, g.category, typeof g.players === "number" ? g.players + (g.players === 1 ? " player" : " players") : null, recent[g.id] ? "Recently played" : null]
      .filter(Boolean).forEach((x) => meta.append(el("span", "", x)));
    body.append(el("h3", "", title));
    if (g.description) body.append(el("p", "", g.description));
    body.append(meta);
    const play = el("a", "gplay", "▶ Play"); play.href = "play.html?game=" + encodeURIComponent(g.id);
    body.append(play);
    a.append(cover, fav, body);
    return a;
  }

  ["#arc-q", "#arc-filter", "#arc-sort"].forEach((s) => $(s).addEventListener("input", draw));
  load();
})();
