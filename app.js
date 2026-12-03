/* Ned — a personal TED talks player.
   Data: data/talks.json (built by fetch-talks.py). Playback: TED's official embed player. */
(() => {
  "use strict";

  // ---------- helpers ----------
  const $ = (s, r = document) => r.querySelector(s);
  const norm = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const PALETTE = ["--red", "--yellow", "--green", "--blue", "--purple", "--orange", "--pink"];
  const LIGHT = new Set(["--yellow", "--blue", "--pink"]);
  const hash = (s) => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h); };
  const colorOf = (s) => PALETTE[hash(s || "x") % PALETTE.length];
  const fmtDur = (sec) => { const m = Math.round(sec / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${m % 60}m`; };
  const fmtClock = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
  const fmtViews = (v) => v >= 1e6 ? `${(v / 1e6).toFixed(v >= 1e7 ? 0 : 1)}M` : v >= 1e3 ? `${Math.round(v / 1e3)}K` : String(v);
  const initials = (n) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const viewColor = (v) => v >= 1e7 ? "--purple" : v >= 3e6 ? "--red" : v >= 1e6 ? "--orange" : v >= 2e5 ? "--green" : "--blue";

  const ICON = {
    play: '<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M3 6h11v2H3zm0 5h11v2H3zm0 5h7v2H3zm13-5 6 4-6 4z"/></svg>',
    queue: '<svg viewBox="0 0 24 24"><path d="M3 6h12v2H3zm0 5h12v2H3zm0 5h8v2H3zm14-2v-3h2v3h3v2h-3v3h-2v-3h-3v-2z"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.7 4.5c2.1 0 3.6 1.2 5.3 3 1.7-1.8 3.2-3 5.3-3 3.7 0 5.8 3.7 4.3 7.2C19.5 16.4 12 21 12 21z"/></svg>',
    heartO: '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.7 4.5c2.1 0 3.6 1.2 5.3 3 1.7-1.8 3.2-3 5.3-3 3.7 0 5.8 3.7 4.3 7.2C19.5 16.4 12 21 12 21zm0-2.4c2.2-1.5 6.1-4.6 7.5-7.7.9-2.1-.3-4.4-2.3-4.4-1.4 0-2.5 1-4.3 3L12 10.4l-.9-.9c-1.8-2-2.9-3-4.3-3-2 0-3.2 2.3-2.3 4.4 1.4 3.1 5.3 6.2 7.5 7.7z"/></svg>',
    similar: '<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="M12 1.5a10.5 10.5 0 1 1 0 21 10.5 10.5 0 0 1 0-21zM8.6 7.2c-1 0-1.6 1-1.6 2.2s.7 2.2 1.6 2.2 1.6-1 1.6-2.2-.7-2.2-1.6-2.2zm6.8 0c-1 0-1.6 1-1.6 2.2s.7 2.2 1.6 2.2 1.6-1 1.6-2.2-.7-2.2-1.6-2.2zM6.2 13.6a6.2 6.2 0 0 0 11.6 0l-1.7-.6a4.4 4.4 0 0 1-8.2 0z"/></svg>',
    person: '<svg viewBox="0 0 24 24"><path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm0 2c-4.4 0-8 2.2-8 5v2h16v-2c0-2.8-3.6-5-8-5z"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="m9.5 16.2-4.2-4.2-1.4 1.4 5.6 5.6L21 7.5 19.6 6z"/></svg>',
    dots: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M15.4 5.4 14 4l-8 8 8 8 1.4-1.4L8.8 12z"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="m12 8-6 6 1.4 1.4 4.6-4.6 4.6 4.6L18 14z"/></svg>',
    down: '<svg viewBox="0 0 24 24"><path d="m12 16 6-6-1.4-1.4-4.6 4.6-4.6-4.6L6 10z"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4L12 13.4 6.4 19 5 17.6 10.6 12 5 6.4z"/></svg>',
    headphones: '<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 0 0-9 9v7a2 2 0 0 0 2 2h2a1 1 0 0 0 1-1v-6a1 1 0 0 0-1-1H5a7 7 0 0 1 14 0h-2a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2a2 2 0 0 0 2-2v-7a9 9 0 0 0-9-9z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zm8 0h4v16h-4z"/></svg>',
    skip: '<svg viewBox="0 0 24 24"><path d="M6 5l9 7-9 7V5zm10 0h2v14h-2z"/></svg>',
    back15: '<svg viewBox="0 0 24 24"><path d="M12 5V2L7 6l5 4V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z"/><text x="12" y="16.5" font-size="7" font-weight="700" text-anchor="middle" font-family="sans-serif">15</text></svg>',
    fwd15: '<svg viewBox="0 0 24 24"><path d="M12 5V2l5 4-5 4V7a6 6 0 1 0 6 6h2a8 8 0 1 1-8-8z"/><text x="12" y="16.5" font-size="7" font-weight="700" text-anchor="middle" font-family="sans-serif">15</text></svg>',
    volume: '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>',
    muted: '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm18.6 6.2L19.4 13l2.2-2.2-1.4-1.4L18 11.6l-2.2-2.2-1.4 1.4 2.2 2.2-2.2 2.2 1.4 1.4 2.2-2.2 2.2 2.2z"/></svg>',
    replay: '<svg viewBox="0 0 24 24"><path d="M12 5V2L7 6l5 4V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z"/></svg>',
    grip: '<svg viewBox="0 0 24 24"><path d="M8 5h3v3H8zm5 0h3v3h-3zM8 10.5h3v3H8zm5 0h3v3h-3zM8 16h3v3H8zm5 0h3v3h-3z"/></svg>',
    search: '<svg viewBox="0 0 24 24"><path d="M10.5 3a7.5 7.5 0 0 1 5.9 12.1l4.8 4.8-1.4 1.4-4.8-4.8A7.5 7.5 0 1 1 10.5 3zm0 2a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z"/></svg>',
  };

  // ---------- persisted state ----------
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem("ts:" + k)) ?? d; } catch { return d; } },
    set(k, v) { localStorage.setItem("ts:" + k, JSON.stringify(v)); },
  };
  const U = {
    saved: store.get("saved", {}),     // id -> timestamp
    watched: store.get("watched", {}), // id -> timestamp
    queue: store.get("queue", []),     // upcoming ids
    now: store.get("now", null),       // currently playing id
    mode: "watch",                     // always video; audio takes over by itself when the phone is locked
  };
  // Talks you saved, watched or queued before this visit stay out of Home; ones you act on now stay (marked) until next time.
  const HIDE = new Set([...Object.keys(U.saved), ...Object.keys(U.watched), ...U.queue, U.now].filter(Boolean));
  // Saved talks stay out of the exploring screens (Browse, subjects, More like this, suggestions) from the next visit on.
  // The queue is one ordered list; the playing talk sits in it and only the highlight moves.
  if (U.now && !U.queue.includes(U.now)) U.queue.unshift(U.now);
  // A talk you've watched lives in Watched, not Saved.
  for (const id of Object.keys(U.watched)) delete U.saved[id];
  store.set("saved", U.saved);
  // One-time cleanup: talks marked watched under the old 90% rule shouldn't sit in the queue.
  if (!store.get("clean1", false)) { U.queue = U.queue.filter((id) => id === U.now || !U.watched[id]); store.set("queue", U.queue); store.set("clean1", true); }
  // What plays after the current talk: the rest of the list, then any earlier ones you skipped.
  const upcoming = () => { const i = U.queue.indexOf(U.now); return i < 0 ? U.queue.slice() : [...U.queue.slice(i + 1), ...U.queue.slice(0, i)]; };
  const SAVED0 = new Set(Object.keys(U.saved));
  const fresh = (t) => !SAVED0.has(t.id);
  const persist = () => { for (const k of ["saved", "watched", "queue", "now", "mode"]) store.set(k, U[k]); updateBadge(); };

  // ---------- data ----------
  let TALKS = [], BY_ID = new Map(), SPEAKERS = new Map(), TOPIC_COUNT = new Map(), IDF = new Map(), HAY = [];

  // Keep a copy of the data on the device: open instantly from it, refresh it in the background.
  async function getJSON(url) {
    if (!("caches" in window)) return (await fetch(url)).json();
    const cache = await caches.open("ned-data");
    const fresh = fetch(url, { cache: "no-cache" }).then(async (r) => { if (r.ok) await cache.put(url, r.clone()); return r; });
    const hit = await cache.match(url);
    if (hit) { fresh.catch(() => {}); return hit.json(); }
    return (await fresh).json();
  }

  async function loadData() {
    const data = await getJSON("data/talks.json");
    TALKS = data.talks;
    // TED's series, events and formats are tagged like topics; keep real subjects only.
    const NOT_SUBJECTS = new Set(["TEDx", "Countdown", "TED Fellows", "The Audacious Project", "TED Membership", "Best of the Web", "TEDMED",
      "interview", "TED-Ed", "TED Residency", "TED Prize", "Mission Blue", "TED en Español", "TED Books", "TED Connects", "demo",
      "animation", "visualizations", "Ideas", "Life", "current events", "TED Talks"]);
    TALKS.forEach((t, i) => {
      t.i = i;
      t.desc = "";
      t.k = t.k.filter((k) => !NOT_SUBJECTS.has(k));
      if (t.img && /^\d\|/.test(t.img)) t.img = data.img[+t.img[0]] + t.img.slice(2) + "?w=640";
      if (typeof t.a === "number") t.a = `https://download.ted.com/products/${t.a}.mp4?apikey=acme-federated_graphql_prod`;
      BY_ID.set(t.id, t);
      for (const [slug, name] of t.sp) {
        if (!SPEAKERS.has(slug)) SPEAKERS.set(slug, { slug, name, talks: [] });
        SPEAKERS.get(slug).talks.push(t);
      }
      for (const k of t.k) TOPIC_COUNT.set(k, (TOPIC_COUNT.get(k) || 0) + 1);
      HAY[i] = { title: norm(t.t), sp: norm(t.s + " " + t.sp.map((s) => s[1]).join(" ")), k: norm(t.k.join(" | ")), desc: "" };
    });
    const N = TALKS.length;
    for (const [k, c] of TOPIC_COUNT) IDF.set(k, Math.log(N / c));
  }

  // Descriptions come second, so the app can start before they arrive.
  async function loadDescriptions() {
    const desc = await getJSON("data/desc.json");
    for (const t of TALKS) { t.desc = desc[t.id] || ""; HAY[t.i].desc = norm(t.desc); }
    const h = location.hash;
    if (h.startsWith("#/talk/")) rerender();
    else if (h.startsWith("#/browse") && $("#q")?.value.trim()) refreshFiltered("search");
  }

  // ---------- recommendation & search ----------
  function related(id, limit = 40) {
    const base = BY_ID.get(id);
    if (!base) return [];
    const topics = new Set(base.k), speakers = new Set(base.sp.map((s) => s[0]));
    const scored = [];
    for (const t of TALKS) {
      if (t.id === id || !fresh(t)) continue;
      let s = 0;
      for (const k of t.k) if (topics.has(k)) s += IDF.get(k);
      if (t.sp.some((x) => speakers.has(x[0]))) s += 6;
      if (s <= 0) continue;
      s += 0.25 * Math.log10(t.v + 10);
      scored.push([s, t]);
    }
    scored.sort((a, b) => b[0] - a[0]);
    return scored.slice(0, limit).map((x) => x[1]);
  }

  // Why a talk showed up under "More like this": same speaker, then the most specific shared subjects.
  function whyRelated(base, t) {
    const sameSp = t.sp.find((x) => base.sp.some((y) => y[0] === x[0]));
    if (sameSp) return `Also by ${sameSp[1]}`;
    const shared = t.k.filter((k) => base.k.includes(k)).sort((a, b) => IDF.get(b) - IDF.get(a)).slice(0, 2);
    return shared.length ? `Also about ${shared.map((k) => k[0].toUpperCase() + k.slice(1)).join(" & ")}` : "";
  }

  function search(q) {
    q = norm(q);
    const tokens = q.split(/\s+/).filter(Boolean);
    if (!tokens.length) return [];
    const out = [];
    for (const t of TALKS) {
      const h = HAY[t.i];
      let score = 0, ok = true;
      for (const tok of tokens) {
        let s = 0;
        if (h.title.includes(tok)) s += 4;
        if (h.sp.includes(tok)) s += 5;
        if (h.k.includes(tok)) s += 2.5;
        if (h.desc.includes(tok)) s += 1;
        if (!s) { ok = false; break; }
        score += s;
      }
      if (!ok) continue;
      if (h.title.includes(q)) score += 4;
      score += 0.35 * Math.log10(t.v + 10);
      out.push([score, t]);
    }
    out.sort((a, b) => b[0] - a[0]);
    return out.map((x) => x[1]);
  }

  // Home feed: popularity + freshness + your taste + a bit of randomness; endless.
  function buildFeed() {
    const taste = new Map();
    const bump = (id, w) => { const t = BY_ID.get(id); if (t) for (const k of t.k) taste.set(k, (taste.get(k) || 0) + w); };
    Object.keys(U.saved).forEach((id) => bump(id, 2));
    Object.keys(U.watched).forEach((id) => bump(id, 1));
    const now = Date.now();
    return TALKS.filter((t) => !HIDE.has(t.id)).map((t) => {
      let s = 0.8 * Math.log10(t.v + 10) + Math.random() * 3.2;
      const age = (now - Date.parse(t.p)) / 864e5;
      if (age < 60) s += 1.5;
      let aff = 0; for (const k of t.k) aff += (taste.get(k) || 0) * (IDF.get(k) || 0);
      s += Math.min(aff / 6, 3);
      return [s, t];
    }).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
  }

  // ---------- filters (length / subject / views / sort) ----------
  const LEN = [["any", "Any length"], ["s", "Under 6 min"], ["m", "6–12 min"], ["l", "12–18 min"], ["xl", "18+ min"]];
  const LEN_TEST = { any: () => true, s: (d) => d < 360, m: (d) => d >= 360 && d < 720, l: (d) => d >= 720 && d < 1080, xl: (d) => d >= 1080 };
  const VIEWS = [["0", "Any views"], ["100000", "100K+ views"], ["1000000", "1M+ views"], ["5000000", "5M+ views"], ["10000000", "10M+ views"]];
  const SORTS_LIB = [["added", "Recently added"], ["popular", "Most popular"], ["least", "Least popular"], ["short", "Shortest"], ["long", "Longest"], ["newest", "Newest talks"]];
  const SORTS = [["relevance", "Best match"], ["popular", "Most popular"], ["least", "Least popular"], ["short", "Shortest"], ["long", "Longest"], ["newest", "Newest talks"]];
  const FILTERS = {}; // per page key
  const getF = (key, sort) => (FILTERS[key] ||= { len: "any", topic: "", views: "0", sort });

  function applyFilters(list, f, addedAt) {
    let out = list.filter((t) => LEN_TEST[f.len](t.d) && t.v >= +f.views && (!f.topic || t.k.includes(f.topic)));
    const by = {
      popular: (a, b) => b.v - a.v, least: (a, b) => a.v - b.v, short: (a, b) => a.d - b.d, long: (a, b) => b.d - a.d,
      newest: (a, b) => b.p.localeCompare(a.p), added: addedAt ? (a, b) => addedAt[b.id] - addedAt[a.id] : null,
    }[f.sort];
    if (by) out = [...out].sort(by);
    return out;
  }

  function filterBar(key, list, f, sorts, { subject = true } = {}) {
    const topics = new Map();
    for (const t of list) for (const k of t.k) topics.set(k, (topics.get(k) || 0) + 1);
    const topicOpts = [...topics].sort((a, b) => b[1] - a[1]).slice(0, 80);
    if (f.topic && !topics.has(f.topic)) topicOpts.unshift([f.topic, 0]);
    const sel = (name, opts, val, def) => `<label class="sel ${val !== def ? "on" : ""}"><select data-filter="${key}" data-name="${name}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${v === val ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;
    const active = f.len !== "any" || f.views !== "0" || f.topic;
    return `<div class="filters">
      ${sel("sort", sorts, f.sort, sorts[0][0])}
      ${sel("len", LEN, f.len, "any")}
      ${subject ? sel("topic", [["", "All subjects"], ...topicOpts.map(([k, c]) => [k, c ? `${k} (${c})` : k])], f.topic, "") : ""}
      ${sel("views", VIEWS, f.views, "0")}
      ${active ? `<button class="clear-filters" data-act="clear-filters" data-key="${key}">Clear</button>` : ""}
    </div>`;
  }

  // ---------- render bits ----------
  const durColor = (d) => (d < 360 ? "--green" : d < 720 ? "--purple" : d < 1080 ? "--orange" : "--red");
  const durPill = (t) => `<span class="views" style="--c:var(${durColor(t.d)})">${fmtClock(t.d)}</span>`;
  const thumb = (t, extra = "") => `<div class="thumb">${t.img ? `<img loading="lazy" src="${esc(t.img)}" alt="">` : ""}${extra}</div>`;
  const heartBtn = (id) => `<button class="row-heart ${U.saved[id] ? "on" : ""}" data-act="save" data-id="${esc(id)}" aria-label="Save">${U.saved[id] ? ICON.heart : ICON.heartO}</button>`;
  const queueBtn = (id) => { const on = U.queue.includes(id); return `<button class="row-heart row-q ${on ? "on" : ""}" data-act="enqueue" data-id="${esc(id)}" aria-label="${on ? "Remove from queue" : "Add to queue"}">${on ? ICON.check : ICON.queue}</button>`; };
  const row = (t, opts = {}) => `<div class="row ${opts.why ? "has-why" : ""} ${U.queue.includes(t.id) ? "queued" : ""}" data-act="talk" data-id="${esc(t.id)}">
      ${opts.lead || ""}${thumb(t)}
      <div class="row-body">
        <div class="row-title">${esc(t.t)}</div>${opts.why ? `<div class="why">${esc(opts.why)}</div>` : ""}
                ${durPill(t)}
      </div>
      ${opts.tail ?? `${opts.queue ? queueBtn(t.id) : heartBtn(t.id)}<button class="more-btn" data-act="sheet" data-id="${esc(t.id)}" aria-label="More options">${ICON.dots}</button>`}
    </div>`;
  const tagChip = (k, label = esc(k)) => { const c = colorOf(k); return `<a class="chip tag-c ${LIGHT.has(c) ? "light" : ""}" style="--c:var(${c})" href="#/topic/${encodeURIComponent(k)}">${label}</a>`; };
  const bigCard = (t) => {
    const c = colorOf(t.k[0]);
    return `<div class="big-card ${U.queue.includes(t.id) ? "queued" : ""} ${LIGHT.has(c) ? "light" : ""}" style="--c:var(${c})" data-act="talk" data-id="${esc(t.id)}">
      <span class="tag">${esc(t.k[0] || "talk")}</span>
      <button class="heart" data-act="save" data-id="${esc(t.id)}" aria-label="Save">${U.saved[t.id] ? ICON.heart : ICON.heartO}</button>
      <h3>${esc(t.t)}</h3><p>${esc(t.s)} · ${fmtClock(t.d)} · ${fmtViews(t.v)} views</p>
      ${t.img ? `<div class="art" style="background-image:url('${esc(t.img)}')"></div>` : ""}
    </div>`;
  };
  const header = (title, sub = "") => `<div class="page-head"><button class="back" data-act="back" aria-label="Back">${ICON.back}</button><div><h1 class="page-title">${esc(title)}</h1>${sub ? `<div class="row-sub">${sub}</div>` : ""}</div></div>`;
  const empty = (title, text) => `<div class="empty"><b>${esc(title)}</b>${esc(text)}</div>`;

  // Endless list: renders rows in chunks as you scroll.
  let pager = null, pagerMore = null;
  function mountPager(containerSel, source, { chunk = 15, rowFn = row } = {}) {
    const box = $(containerSel);
    if (!box) return;
    let i = 0;
    const sentinel = document.createElement("div");
    sentinel.className = "sentinel";
    box.after(sentinel);
    const more = () => {
      const items = typeof source === "function" ? source(i, chunk) : source.slice(i, i + chunk);
      if (!items.length) { sentinel.textContent = ""; obs.disconnect(); return false; }
      box.insertAdjacentHTML("beforeend", items.map((t) => rowFn(t)).join(""));
      i += items.length;
      sentinel.textContent = "Loading more…";
      return true;
    };
    const obs = new IntersectionObserver((e) => { if (e[0].isIntersecting) more(); }, { root: $("#view"), rootMargin: "600px" });
    obs.observe(sentinel);
    more();
    pager = obs; pagerMore = more;
  }
  // Render enough list rows that the page can scroll back to where you were.
  function fillTo(y) {
    const v = $("#view");
    for (let g = 0; pagerMore && v.scrollHeight - v.clientHeight < y && g < 300; g++) if (!pagerMore()) break;
  }

  // ---------- pages ----------
  let FEED = null;
  const PAGES = {
    home() {
      FEED ||= buildFeed();
      const recent = TALKS.filter((t) => !HIDE.has(t.id) && (Date.now() - Date.parse(t.p)) / 864e5 < 120).sort((a, b) => b.v - a.v).slice(0, 10);
      const topTopics = [...TOPIC_COUNT].sort((a, b) => b[1] - a[1]).slice(0, 18).map((x) => x[0]);
      const savedCount = Object.keys(U.saved).length;
      return {
        html: `<h1 class="hero-title">Ned<span class="dot">.</span></h1>
          <div class="chips">${topTopics.map((k) => tagChip(k)).join("")}</div>
          <h2 class="h2">Popular right now 🔥</h2>
          <div class="carousel">${recent.map(bigCard).join("")}</div>
          <h2 class="h2">For you</h2>
          <div class="list" id="feed"></div>`,
        after() {
          let n = 0;
          mountPager("#feed", (_, c) => {
            if (n + c > FEED.length) { FEED = FEED.concat(buildFeed()); } // never runs out
            const items = FEED.slice(n, n + c); n += c; return items;
          }, { chunk: 12 });
        },
      };
    },

    browse(params) {
      const q = params.get("q") || "";
      const topics = [...TOPIC_COUNT].sort((a, b) => b[1] - a[1]).slice(0, 24);
      return {
        html: `<h1 class="page-title" style="font-size:44px;margin:6px 0 12px">Browse</h1>
          <div class="search"><div class="search-box">${ICON.search}<input id="q" type="search" placeholder="Talks, speakers, subjects…" value="${esc(q)}" autocomplete="off" enterkeyhint="search"></div></div>
          <div id="results"></div>`,
        after() {
          const input = $("#q");
          const run = () => renderSearch(input.value.trim(), topics);
          let tm;
          input.addEventListener("input", () => {
            clearTimeout(tm);
            tm = setTimeout(() => { history.replaceState(null, "", "#/browse" + (input.value.trim() ? "?q=" + encodeURIComponent(input.value.trim()) : "")); run(); }, 160);
          });
          run();
          if (!q) setTimeout(() => input.focus({ preventScroll: true }), 50);
        },
      };
    },

    topic(params, name) {
      const list = TALKS.filter((t) => t.k.includes(name) && fresh(t));
      return listPage({ key: "topic:" + name, title: name, sub: `${list.length} talks`, list, sorts: SORTS.slice(1), subject: false, color: colorOf(name) });
    },

    speaker(params, slug) {
      const sp = SPEAKERS.get(slug);
      if (!sp) return { html: header("Speaker") + empty("Not found", "We couldn't find that speaker.") };
      const list = sp.talks;
      const total = list.reduce((s, t) => s + t.v, 0);
      const c = colorOf(sp.name);
      return {
        html: `<div class="page-head"><button class="back" data-act="back" aria-label="Back">${ICON.back}</button></div>
          <div class="speaker-hero"><div class="av-xl" style="--c:var(${c})">${esc(initials(sp.name))}</div>
            <h1>${esc(sp.name)}</h1>
            <div class="stats"><span>${list.length} talk${list.length > 1 ? "s" : ""}</span><span>${fmtViews(total)} views</span></div>
          </div>
          <div class="list">${[...list].sort((a, b) => b.v - a.v).map((t) => row(t)).join("")}</div>`,
      };
    },

    similar(params, id) {
      const t = BY_ID.get(id);
      if (!t) return { html: header("More like this") + empty("Not found", "") };
      return listPage({ key: "sim:" + id, title: "More like this", sub: esc(t.t), list: related(id, 120), sorts: SORTS,
        rowFn: (x) => row(x, { why: whyRelated(t, x) }) });
    },

    talk(params, id) {
      const t = BY_ID.get(id);
      if (!t) return { html: header("Talk") + empty("Not found", "This talk isn't in the catalog.") };
      const playing = U.now === id;
      const rel = related(id, 60);
      const inQueue = U.queue.includes(id);
      return {
        html: `${playing ? `<button class="back talk-top-back" data-act="back" aria-label="Back">${ICON.back}</button>` :
          `<div class="poster" style="background-image:url('${esc(t.img)}')" data-act="play" data-id="${esc(id)}">
              <button class="back" data-act="back" aria-label="Back">${ICON.back}</button>
              <span class="play-big">${ICON.play}</span></div>`}
          <h1 class="talk-title">${esc(t.t)}</h1>
          <div class="meta">${t.sp.map(([slug, name]) => `<a class="meta-speaker" href="#/speaker/${encodeURIComponent(slug)}">${esc(name)}</a>`).join("")}<span>${fmtClock(t.d)}</span><span>${fmtViews(t.v)} views</span><span>${new Date(t.p).toLocaleDateString(undefined, { year: "numeric", month: "short" })}</span></div>
          <div class="cta-row">
            <button class="act cta ${U.saved[id] ? "on" : ""}" data-act="save" data-id="${esc(id)}">${U.saved[id] ? ICON.heart : ICON.heartO}${U.saved[id] ? "Saved" : "Save"}</button>
            <button class="act cta second ${inQueue ? "on" : ""}" data-act="enqueue" data-id="${esc(id)}">${ICON.queue}${inQueue ? "In queue" : "Add to queue"}</button>
          </div>
          <p class="desc clamp" id="desc">${esc(t.desc)}${t.desc.length >= 280 ? "…" : ""}</p><button class="see-more" id="descMore" data-act="desc-more" hidden>See more</button>
          <div class="topic-chips">${t.k.map((k) => tagChip(k)).join("")}</div>
          <a class="btn orange" style="width:100%" href="#/similar/${encodeURIComponent(id)}">${ICON.similar} More like this</a>
          <h2 class="h2">More talks for you</h2>
          <div class="list" id="relList"></div>`,
        after() {
          mountPager("#relList", rel, { chunk: 10 });
          const d = $("#desc"); if (d && d.scrollHeight > d.clientHeight + 2) $("#descMore").hidden = false;
        },
      };
    },

    library(params) {
      const tab = params.get("tab") === "watched" ? "watched" : "saved";
      const map = U[tab];
      const list = Object.keys(map).map((id) => BY_ID.get(id)).filter(Boolean);
      const key = "lib:" + tab;
      const f = getF(key, tab === "saved" ? "popular" : "added");
      const shown = applyFilters(list, f, map);
      const ns = Object.keys(U.saved).length, nw = Object.keys(U.watched).length;
      return {
        html: `<h1 class="page-title" style="font-size:44px;margin:6px 0 4px">Library</h1>
          <div class="seg"><button class="${tab === "saved" ? "on" : ""}" data-act="go" data-href="#/library?tab=saved">Saved<em>${ns}</em></button>
            <button class="${tab === "watched" ? "on" : ""}" data-act="go" data-href="#/library?tab=watched">Watched<em>${nw}</em></button></div>
          ${list.length ? filterBar(key, list, f, SORTS_LIB) : ""}
          <div class="list" id="libList"></div>
          ${!list.length ? empty(tab === "saved" ? "Nothing saved yet" : "Nothing watched yet", tab === "saved" ? "Tap the heart on any talk to keep it here." : "Talks you finish show up here, and leave Saved.") :
            !shown.length ? empty("No matches", "Try loosening the filters.") : ""}
`,
        after() { mountPager("#libList", shown, { chunk: 20, rowFn: (t) => row(t, { queue: true }) }); },
      };
    },

  };

  function upNextBlock() {
    const q = U.queue.map((id) => BY_ID.get(id)).filter(Boolean);
    return `<h2 class="h2">Up next ${q.length ? `<small><button class="link" data-act="queue-open">See all (${q.length})</button></small>` : ""}</h2>
      ${q.length ? `<div class="list">${q.slice(0, 3).map((t) => row(t)).join("")}</div>`
        : `<div class="row-sub">Nothing queued. Tap “Add to queue” on any talk.</div>`}`;
  }
  function queueSheetHtml() {
    const q = U.queue.map((id) => BY_ID.get(id)).filter(Boolean);
    const total = q.reduce((x, t) => x + t.d, 0);
    const qrow = (t, playing) => `<div class="q-row ${playing ? "playing" : ""}" data-act="${playing ? "talk" : "q-play"}" data-id="${esc(t.id)}">
        <span class="q-handle" aria-label="Drag to reorder">${ICON.grip}</span>
        ${thumb(t, playing ? `<span class="now-prog" aria-label="Playing now"><i id="qProg"></i></span>` : "")}
        <div class="row-body"><div class="row-title">${esc(t.t)}</div>${durPill(t)}</div>
        <button class="more-btn" data-act="q-remove" data-id="${esc(t.id)}" aria-label="Remove">${ICON.x}</button>
      </div>`;
    return `<div class="grab"></div>
      <div class="q-head"><h2 class="page-title">Queue</h2><span class="row-sub">${q.length ? `${q.length} talks · ${fmtDur(total)}` : ""}</span>
        <button class="back" data-act="sheet-close" aria-label="Close">${ICON.down}</button></div>
      ${q.length ? `<div class="q-list" id="qList">${q.map((t) => qrow(t, t.id === U.now)).join("")}</div>`
        : empty("Your queue is empty", "Tap “Add to queue” on any talk.")}`;
  }
  // Drag the handle to reorder: the row follows your finger and swaps with the rows it passes.
  document.addEventListener("pointerdown", (e) => {
    const h = e.target.closest(".q-handle");
    if (!h) return;
    e.preventDefault();
    const rowEl = h.closest(".q-row"), list = rowEl.parentElement;
    rowEl.classList.add("dragging");
    h.setPointerCapture(e.pointerId);
    const move = (ev) => {
      for (const other of list.querySelectorAll(".q-row:not(.dragging)")) {
        const r = other.getBoundingClientRect(), mid = r.top + r.height / 2;
        const before = rowEl.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_PRECEDING;
        if (before && ev.clientY < mid) { list.insertBefore(rowEl, other); break; }
        if (!before && ev.clientY > mid) { other.after(rowEl); }
      }
    };
    const up = () => {
      h.removeEventListener("pointermove", move); h.removeEventListener("pointerup", up); h.removeEventListener("pointercancel", up);
      rowEl.classList.remove("dragging");
      const order = [...list.querySelectorAll(".q-row")].map((r) => r.dataset.id);
      if (order.join() !== U.queue.join()) { U.queue = order; persist(); softRefresh(); }
    };
    h.addEventListener("pointermove", move); h.addEventListener("pointerup", up); h.addEventListener("pointercancel", up);
  });
  const queueOpen = () => $("#sheet").classList.contains("q-sheet") && !$("#sheet").hidden;
  function openQueue() {
    const sh = $("#sheet");
    sh.classList.add("q-sheet"); sh.innerHTML = queueSheetHtml();
    sh.hidden = false; $("#sheetBackdrop").hidden = false;
  }

  function listPage({ key, title, sub, list, sorts, subject = true, rowFn = row, color = "" }) {
    const f = getF(key, sorts[0][0]);
    const shown = applyFilters(list, f);
    return {
      html: `<div class="sticky-head ${color ? "tinted" : ""} ${LIGHT.has(color) ? "light" : ""}" ${color ? `style="--c:var(${color})"` : ""}>${header(title, sub)}${filterBar(key, list, f, sorts, { subject })}</div>
        <div class="result-count">${shown.length} talks</div><div class="list" id="lp"></div>
        ${shown.length ? "" : empty("No matches", "Try loosening the filters.")}`,
      after() { mountPager("#lp", shown, { rowFn }); },
    };
  }

  // Search results laid out like TED's: count, tabs, sections, highlighted matches.
  const SR = { q: "", tab: "all" };
  function highlight(text, words) {
    const h = esc(text);
    if (!words.length) return h;
    const re = new RegExp("(" + words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")", "gi");
    return h.split(/(&[^;\s]+;)/).map((part, i) => (i % 2 ? part : part.replace(re, "<mark>$1</mark>"))).join("");
  }
  function ago(p) {
    const d = (Date.now() - Date.parse(p)) / 864e5;
    if (d < 1) return "today";
    if (d < 30) return `${Math.floor(d)} day${d < 2 ? "" : "s"} ago`;
    if (d < 365) return `${Math.floor(d / 30)} month${d < 60 ? "" : "s"} ago`;
    return `${Math.floor(d / 365)} year${d < 730 ? "" : "s"} ago`;
  }
  const srItem = (t, words) => `<div class="sr-item" data-act="talk" data-id="${esc(t.id)}">
      <div class="sr-head"><div class="sr-title">${highlight(t.t, words)}</div>${heartBtn(t.id)}<button class="more-btn" data-act="sheet" data-id="${esc(t.id)}" aria-label="More options">${ICON.dots}</button></div>
      <div class="sr-body">${thumb(t)}<div class="sr-text">
        ${t.desc ? `<p class="sr-desc">${highlight(t.desc, words)}</p>` : ""}
        <div class="sr-meta">${highlight(t.s, words)} · ${fmtViews(t.v)} plays · ${ago(t.p)}</div>
        ${durPill(t)}
      </div></div>
    </div>`;
  const spItem = (sp, words) => {
    const v = sp.talks.reduce((x, t) => x + t.v, 0);
    return `<a class="sp-row" href="#/speaker/${encodeURIComponent(sp.slug)}"><span class="av" style="--c:var(${colorOf(sp.name)})">${esc(initials(sp.name))}</span>
      <div><b>${highlight(sp.name, words)}</b><span class="row-sub">${sp.talks.length} talk${sp.talks.length > 1 ? "s" : ""} · ${fmtViews(v)} plays</span></div></a>`;
  };
  function renderSearch(q, topics) {
    const box = $("#results");
    if (pager) pager.disconnect();
    pager = null; pagerMore = null;
    if (!q) {
      box.innerHTML = `<h2 class="h2">Subjects</h2><div class="topic-grid">${topics.map(([k, c]) => {
        const col = colorOf(k);
        return `<a class="topic-tile ${LIGHT.has(col) ? "light" : ""}" style="--c:var(${col})" href="#/topic/${encodeURIComponent(k)}"><b>${esc(k)}</b><span>${c} talks</span></a>`;
      }).join("")}</div>
      <h2 class="h2">Most viewed ever</h2><div class="list" id="srList"></div>`;
      mountPager("#srList", TALKS.filter(fresh).sort((a, b) => b.v - a.v), { chunk: 15 });
      return;
    }
    if (q !== SR.q) { SR.q = q; SR.tab = "all"; }
    const words = q.split(/\s+/).filter((w) => w.length > 1);
    const nq = norm(q), toks = nq.split(/\s+/).filter(Boolean);
    const talks = search(q);
    const people = [...SPEAKERS.values()].filter((sp) => { const n = norm(sp.name); return toks.every((x) => n.includes(x)); })
      .sort((a, b) => b.talks.length - a.talks.length);
    const tops = [...TOPIC_COUNT].filter(([k]) => norm(k).includes(nq)).sort((a, b) => b[1] - a[1]);
    const total = talks.length + people.length + tops.length;
    const tab = SR.tab;
    const tabs = [["all", "All results", total], ["talks", "Talks", talks.length], ["people", "Speakers", people.length], ["topics", "Topics", tops.length]];
    const topicChips = (list) => `<div class="topic-chips">${list.map(([k, c]) => tagChip(k, `${highlight(k, words)} · ${c}`)).join("")}</div>`;
    let body = "";
    if (!total) body = empty("No results", "Try a speaker's name or a subject like “climate”.");
    else if (tab === "all") {
      if (people.length) body += `<h2 class="h2">Speakers <small>${people.length}</small></h2>${people.map((sp) => spItem(sp, words)).join("")}`;
      if (tops.length) body += `<h2 class="h2">Topics <small>${tops.length}</small></h2>${topicChips(tops)}`;
      if (talks.length) body += `<h2 class="h2">Talks <small>${talks.length}</small></h2><div class="list" id="srList"></div>`;
    } else if (tab === "people") body = people.map((sp) => spItem(sp, words)).join("");
    else if (tab === "topics") body = topicChips(tops);
    box.innerHTML = `<div class="sr-count">${total.toLocaleString()} result${total === 1 ? "" : "s"} for “${esc(q)}”</div>
      <div class="sr-tabs">${tabs.map(([k, l, n]) => `<button class="${tab === k ? "on" : ""}" data-act="sr-tab" data-tab="${k}">${l}<em>${n}</em></button>`).join("")}</div>
      ${tab === "talks" ? `${filterBar("search", talks, getF("search", "relevance"), SORTS)}<div class="list" id="srList"></div>` : body}`;
    if (tab === "talks") mountPager("#srList", applyFilters(talks, getF("search", "relevance")), { chunk: 12, rowFn: (t) => srItem(t, words) });
    else if (tab === "all" && talks.length) mountPager("#srList", talks, { chunk: 12, rowFn: (t) => srItem(t, words) }); // every result, loads as you scroll
  }

  // ---------- router ----------
  const scrollMemo = new Map();
  function route() {
    let raw = location.hash.slice(1) || "/home";
    if (raw.startsWith("/queue")) { history.replaceState(null, "", "#/home"); raw = "/home"; setTimeout(openQueue); }
    const [path, qs] = raw.split("?");
    const params = new URLSearchParams(qs || "");
    const parts = path.split("/").filter(Boolean).map(decodeURIComponent);
    const name = PAGES[parts[0]] ? parts[0] : "home";
    if (pager) { pager.disconnect(); pager = null; pagerMore = null; }
    const page = PAGES[name](params, parts[1]);
    const view = $("#view");
    view.innerHTML = page.html;
    page.after?.();
    const y = scrollMemo.get(raw) || 0;
    fillTo(y); view.scrollTop = y;
    const tab = { talk: null, similar: null, speaker: null, topic: "browse" }[name] ?? name;
    document.querySelectorAll(".nav a").forEach((a) => a.classList.toggle("on", a.dataset.tab === tab));
    layoutDock(name === "talk" && parts[1] === U.now);
  }
  $("#view").addEventListener("scroll", () => scrollMemo.set(location.hash.slice(1) || "/home", $("#view").scrollTop), { passive: true });
  const rerender = () => { const v = $("#view"), top = v.scrollTop; route(); fillTo(top); v.scrollTop = top; if (queueOpen()) $("#sheet").innerHTML = queueSheetHtml(); };
  // Small updates without rebuilding the page (keeps your scroll position).
  function softRefresh() {
    layoutDock($("#dock").classList.contains("full"));
    if (queueOpen()) $("#sheet").innerHTML = queueSheetHtml();
    renderQbar();
    document.querySelectorAll('[data-act="enqueue"].act').forEach((b) => {
      const inQ = U.queue.includes(b.dataset.id);
      b.classList.toggle("on", inQ); b.innerHTML = ICON.queue + (inQ ? "In queue" : "Add to queue");
    });
    document.querySelectorAll(".row-q").forEach((b) => b.outerHTML = queueBtn(b.dataset.id));
    document.querySelectorAll(".row[data-id], .big-card[data-id]").forEach((n) => n.classList.toggle("queued", U.queue.includes(n.dataset.id)));
    const un = $("#upNext"); if (un) un.innerHTML = upNextBlock();
  }
  function updateSavedUi(id) {
    const on = !!U.saved[id];
    document.querySelectorAll(`[data-act="save"][data-id="${CSS.escape(id)}"]`).forEach((b) => {
      b.classList.toggle("on", on);
      b.innerHTML = (on ? ICON.heart : ICON.heartO) + (b.classList.contains("act") ? (on ? "Saved" : "Save") : "");
    });
    const pill = $(".pill-stat"); if (pill) pill.lastChild.textContent = ` ${Object.keys(U.saved).length} saved`;
  }

  // ---------- player ----------
  // One <video> for watching (TED's adaptive stream, with subtitles) and one <audio> for Listen mode.
  // Talks start from your tap, so they play with sound. When a talk ends nothing starts by itself.
  const audio = $("#audio"), video = $("#video");
  const RATES = [1, 1.25, 1.5, 1.75, 2, 0.75];
  let rate = store.get("rate", 1), ccLang = store.get("cc", ""), hls = null;
  // Only Apple browsers really play HLS natively (others may claim "maybe" and then fail).
  const ua = navigator.userAgent;
  const isApple = /iP(hone|ad|od)/.test(ua) || (/Safari/.test(ua) && !/Chrome|Chromium|CriOS|Edg|Android/.test(ua));
  const nativeHls = isApple && !!video.canPlayType("application/vnd.apple.mpegurl");
  const streamUrl = (t) => {
    if (!t.h) return "";
    const [pm, intro] = t.h.split(":");
    return `https://hls.ted.com/project_masters/${pm}/manifest.m3u8${intro ? "?intro_master_id=" + intro : ""}`;
  };
  function loadHlsLib() { // only for browsers without built-in HLS (iPhone has it)
    if (nativeHls) return Promise.resolve(null);
    return (loadHlsLib.p ||= new Promise((res) => {
      const sc = document.createElement("script");
      sc.src = "https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js";
      sc.onload = () => res(window.Hls); sc.onerror = () => res(null);
      document.head.append(sc);
    }));
  }
  loadHlsLib();
  let bgAudio = false, wantPlay = false; // bgAudio: phone locked/app left, the talk continues as audio
  const isListen = () => bgAudio;
  // On iPhone the sound comes from the audio player and the video plays muted, following it:
  // iPhone keeps a playing audio player going when you leave the app or lock, but always pauses video.
  let master = "video";
  const pairOk = (t) => nativeHls && !!(t && t.h && t.a);
  const media = () => (bgAudio || master === "audio" ? audio : video);

  function clearMedia(m) {
    if (m === video && hls) { hls.destroy(); hls = null; }
    if (!m.dataset.id) return;
    m.pause(); m.removeAttribute("src"); m.load(); delete m.dataset.id;
  }
  function loadPair(t, { autoplay = false, at = 0 } = {}) {
    master = "audio";
    if (video.dataset.id !== t.id) { clearMedia(video); video.dataset.id = t.id; video.src = streamUrl(t); }
    if (audio.dataset.id !== t.id) { clearMedia(audio); audio.dataset.id = t.id; audio.src = t.a; }
    video.muted = true; audio.muted = false;
    $("#dock").classList.remove("ended");
    if (at) audio.addEventListener("loadedmetadata", () => { audio.currentTime = at; }, { once: true });
    audio.defaultPlaybackRate = audio.playbackRate = rate; video.defaultPlaybackRate = video.playbackRate = rate;
    if (autoplay) { audio.play().catch(() => {}); video.play().catch(() => {}); }
    setSessionInfo(t); syncPlayer();
  }
  function setSessionInfo(t) {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: t.t, artist: t.s, album: "Ned",
      artwork: t.img ? [{ src: t.img, sizes: "640x360", type: "image/jpeg" }] : [] });
  }
  async function loadMedia(t, mode, { autoplay = false, at = 0 } = {}) {
    if (mode === "watch" && pairOk(t)) return loadPair(t, { autoplay, at });
    master = "video";
    const m = mode === "listen" ? audio : video;
    clearMedia(mode === "listen" ? video : audio);
    clearMedia(m);
    m.dataset.id = t.id; m.muted = false;
    $("#dock").classList.remove("ended");
    if (at) m.addEventListener("loadedmetadata", () => { m.currentTime = at; }, { once: true });
    const url = mode === "watch" ? streamUrl(t) : "";
    if (!url) m.src = t.a || "";
    else if (nativeHls) m.src = url;
    else {
      const Hls = await loadHlsLib();
      if (m.dataset.id !== t.id) return;
      if (Hls && Hls.isSupported()) {
        hls = new Hls({ capLevelToPlayerSize: true });
        hls.on(Hls.Events.SUBTITLE_TRACKS_UPDATED, applyCc);
        hls.loadSource(url); hls.attachMedia(m);
      } else m.src = t.a || "";
    }
    m.defaultPlaybackRate = m.playbackRate = rate;
    if (autoplay) m.play().catch(() => {});
    setSessionInfo(t);
    syncPlayer();
  }

  function layoutDock(full) {
    const dock = $("#dock"), app = $("#app");
    const t = U.now && BY_ID.get(U.now);
    if (!t) {
      clearMedia(video); clearMedia(audio); $("#embed").innerHTML = ""; delete $("#embed").dataset.id;
      const nx = BY_ID.get(upcoming()[0]);
      if (!nx) { dock.hidden = true; dock.classList.remove("ready"); app.classList.remove("has-mini", "player-full"); renderQbar(); return; } // nothing at all
      // Nothing playing but talks queued: the bar shows the next one, ready to play.
      $("#art").style.backgroundImage = `url("${nx.img}")`;
      $("#dockTitle").textContent = nx.t; $("#dockSub").textContent = nx.s;
      dock.hidden = false; dock.classList.remove("full", "empty", "listening", "embed"); dock.classList.add("mini", "ready");
      app.classList.add("has-mini"); app.classList.remove("player-full");
      renderQbar(); syncPlayer();
      return;
    }
    const listen = isListen();
    const embed = !t.h && !t.a; // a few talks only exist in TED's own player
    if (embed) {
      clearMedia(video); clearMedia(audio);
      if ($("#embed").dataset.id !== t.id) {
        $("#embed").innerHTML = `<iframe src="https://embed.ted.com/talks/${encodeURIComponent(t.id)}" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen title="${esc(t.t)}"></iframe>`;
        $("#embed").dataset.id = t.id;
      }
    } else {
      if ($("#embed").dataset.id) { $("#embed").innerHTML = ""; delete $("#embed").dataset.id; }
      if (media().dataset.id !== t.id) loadMedia(t, listen ? "listen" : "watch");
    }
    $("#art").style.backgroundImage = `url("${t.img}")`;
    dock.classList.remove("idle", "empty", "ready");
    dock.classList.toggle("listening", listen);
    dock.classList.toggle("embed", embed);
    $("#dockTitle").textContent = t.t;
    $("#dockSub").textContent = t.s;
    dock.hidden = false;
    dock.classList.toggle("full", full);
    dock.classList.toggle("mini", !full);
    app.classList.toggle("player-full", full);
    app.classList.toggle("has-mini", !full);
    renderQbar();
    syncPlayer();
  }
  // On the video page the player sits on top, so a slim bar at the bottom shows what's next and opens the queue.
  function renderQbar() {
    const bar = $("#qbar"), t = U.now && BY_ID.get(U.now), on = $("#app").classList.contains("player-full") && !!t;
    bar.hidden = !on; $("#app").classList.toggle("has-qbar", on);
    if (!on) return;
    // Same bottom bar as on every other page: the playing talk, play/pause and the queue.
    bar.innerHTML = `<div class="qb-thumb" style="background-image:url('${esc(t.img)}')"></div>
      <div class="qb-info"><b>${esc(t.t)}</b></div>
      <button class="icon-btn pp qb-pp" data-act="toggle" aria-label="Play or pause">${media().paused ? ICON.play : ICON.pause}</button>
      <span class="qb-btn">${ICON.queue}</span>`;
  }

  function syncPlayer() {
    const m = media(), t = U.now && BY_ID.get(U.now);
    const dur = isFinite(m.duration) && m.duration > 0 ? m.duration : t?.d || 0;
    const cur = m.currentTime || 0;
    document.querySelectorAll(".pp").forEach((b) => (b.innerHTML = m.paused ? ICON.play : ICON.pause));
    const bar = $("#seekBar");
    if (!bar.matches(":active")) { bar.max = Math.floor(dur); bar.value = Math.floor(cur); }
    bar.style.setProperty("--p", dur ? (bar.value / dur) * 100 + "%" : "0%");
    $("#tCur").textContent = `${fmtClock(Math.floor(cur))} / ${fmtClock(Math.floor(dur))}`;
    $("#muteBtn").innerHTML = m.muted ? ICON.muted : ICON.volume;
    $("#speedBtn").textContent = rate + "×";
    $("#ccBtn").classList.toggle("on", !!ccLang);
    $("#dock").classList.toggle("paused", m.paused);
    $("#miniProg").style.width = dur ? (cur / dur) * 100 + "%" : "0";
    const qp = document.getElementById("qProg"); if (qp) qp.style.width = dur ? (cur / dur) * 100 + "%" : "0";
  }
  for (const m of [audio, video]) {
    ["play", "pause", "timeupdate", "loadedmetadata", "volumechange", "ratechange"].forEach((ev) => m.addEventListener(ev, syncPlayer));
    m.addEventListener("play", () => $("#dock").classList.remove("ended"));
    m.addEventListener("ended", (e) => { if (e.target === media()) onEnded(); }); // only reaching the end counts as watched
  }
  document.addEventListener("input", (e) => {
    if (e.target.id !== "seekBar") return;
    media().currentTime = +e.target.value; syncPlayer(); pokeControls();
  });

  // Watched talks leave Saved and move to Watched.
  function markWatched(id) {
    if (U.watched[id] || U.queue.includes(id)) return; // still queued = not done with it yet
    U.watched[id] = Date.now(); delete U.saved[id];
    persist(); updateSavedUi(id);
  }
  // End of a talk: the next one in the queue starts by itself.
  function onEnded() {
    const done = U.now;
    if (done) { U.queue = U.queue.filter((x) => x !== done); markWatched(done); } // finished talks leave the list
    if (U.queue.length) return playNextInQueue();
    wantPlay = false; persist(); showEnded();
  }
  // Leaving the app or locking the phone: browsers pause video, so continue the same talk as audio.
  function unlockAudio(t) { // let the audio player start later without a tap (iPhone rule)
    if (!nativeHls || !t.a) return;
    audio.src = t.a; audio.dataset.id = t.id; audio.muted = true;
    audio.play().then(() => { audio.pause(); audio.muted = false; }).catch(() => { audio.muted = false; });
  }
  // The muted video follows the audio player (iPhone).
  const following = () => master === "audio" && U.now && video.dataset.id === U.now;
  audio.addEventListener("play", () => { if (following() && !document.hidden) video.play().catch(() => {}); });
  audio.addEventListener("pause", () => { if (following()) video.pause(); });
  audio.addEventListener("seeked", () => { if (following()) video.currentTime = audio.currentTime; });
  audio.addEventListener("ratechange", () => { if (following()) video.playbackRate = audio.playbackRate; });
  audio.addEventListener("timeupdate", () => {
    if (!following() || document.hidden || audio.paused) return;
    if (Math.abs(video.currentTime - audio.currentTime) > 0.8) video.currentTime = audio.currentTime;
    if (video.paused && !video.seeking) video.play().catch(() => {});
  });
  // In iPhone's own full-screen player the buttons act on the video, so pass them on to the audio.
  video.addEventListener("pause", () => { if (following() && video.webkitDisplayingFullscreen && !audio.paused) audio.pause(); });
  video.addEventListener("play", () => { if (following() && video.webkitDisplayingFullscreen && audio.paused) audio.play().catch(() => {}); });
  video.addEventListener("seeked", () => { if (following() && video.webkitDisplayingFullscreen && Math.abs(video.currentTime - audio.currentTime) > 1) audio.currentTime = video.currentTime; });
  document.addEventListener("visibilitychange", () => {
    const t = U.now && BY_ID.get(U.now);
    if (!t) return;
    if (document.hidden) {
      if (master === "audio" || !wantPlay || bgAudio || !t.a) return; // audio player just keeps going
      const at = video.currentTime;
      video.pause(); bgAudio = true;
      if (audio.dataset.id !== t.id) { audio.src = t.a; audio.dataset.id = t.id; }
      audio.muted = false; audio.currentTime = at; audio.playbackRate = rate;
      audio.play().catch(() => {});
    } else if (master === "audio") {
      if (video.dataset.id !== t.id) loadPair(t);
      video.currentTime = audio.currentTime;
      if (!audio.paused) video.play().catch(() => {});
      syncPlayer();
    } else if (bgAudio) {
      const at = audio.currentTime, playing = !audio.paused;
      audio.pause(); bgAudio = false;
      if (video.dataset.id === t.id) { video.currentTime = at; if (playing) video.play().catch(() => {}); }
      syncPlayer();
    }
  });
  function showEnded() {
    const n = upcoming().length && BY_ID.get(upcoming()[0]);
    $("#plEnd").innerHTML = `${n ? `<div class="pl-next"><span class="label">Up next</span><b>${esc(n.t)}</b><span>${esc(n.s)}</span></div>
        <button class="btn" data-act="next">${ICON.play} Play next talk</button>` : ""}
      <button class="btn ghost" data-act="replay">${ICON.replay} Replay</button>`;
    $("#dock").classList.add("ended");
    syncPlayer();
  }

  // Controls show on tap and fade while playing.
  let hideT;
  function pokeControls() {
    const d = $("#dock");
    d.classList.add("show-ctl"); clearTimeout(hideT);
    hideT = setTimeout(() => { if (!media().paused) d.classList.remove("show-ctl"); }, 3000);
  }
  $("#dockVideo").addEventListener("click", (e) => {
    const d = $("#dock");
    if (d.classList.contains("mini")) { if (U.now) location.hash = "#/talk/" + encodeURIComponent(U.now); return; }
    if (e.target.closest("button, input")) { pokeControls(); return; }
    if (d.classList.contains("show-ctl")) d.classList.remove("show-ctl"); else pokeControls();
  });

  // Subtitles
  function ccTracks() {
    if (hls) return hls.subtitleTracks.map((x, i) => ({ lang: x.lang, label: x.name || x.lang, i }));
    return [...video.textTracks].filter((x) => /subtitles|captions/.test(x.kind)).map((x) => ({ lang: x.language, label: x.label || x.language }));
  }
  function applyCc() {
    if (hls) {
      const i = ccLang ? hls.subtitleTracks.findIndex((x) => x.lang === ccLang) : -1;
      hls.subtitleTrack = i; hls.subtitleDisplay = i >= 0;
    } else for (const x of video.textTracks) if (/subtitles|captions/.test(x.kind)) x.mode = ccLang && x.language === ccLang ? "showing" : "disabled";
    syncPlayer();
  }
  video.textTracks.addEventListener("addtrack", () => setTimeout(applyCc));
  function openCc() {
    const tr = ccTracks().sort((a, b) => (b.lang === ccLang) - (a.lang === ccLang) || (b.lang === "en") - (a.lang === "en") || a.label.localeCompare(b.label));
    if (!tr.length) return toast("No subtitles for this talk");
    const tick = (on) => (on ? ICON.check : '<span style="width:22px;flex:none"></span>');
    const sh = $("#sheet");
    sh.className = "sheet list-sheet";
    sh.innerHTML = `<div class="grab"></div><h2 class="h2" style="margin:2px 8px 6px">Subtitles</h2>
      <button class="opt" data-act="cc-set" data-lang="">${tick(!ccLang)}Off</button>
      ${tr.map((x) => `<button class="opt" data-act="cc-set" data-lang="${esc(x.lang)}">${tick(x.lang === ccLang)}${esc(x.label)}</button>`).join("")}`;
    sh.hidden = false; $("#sheetBackdrop").hidden = false;
  }

  if ("mediaSession" in navigator) {
    const ms = navigator.mediaSession, on = (a, f) => { try { ms.setActionHandler(a, f); } catch {} };
    on("play", () => { wantPlay = true; media().play(); });
    on("pause", () => { wantPlay = false; media().pause(); });
    on("nexttrack", () => playNextInQueue()); // only when you press skip
    on("previoustrack", () => (media().currentTime = 0));
    on("seekbackward", () => (media().currentTime = Math.max(0, media().currentTime - 10)));
    on("seekforward", () => (media().currentTime += 10));
    on("seekto", (d) => (media().currentTime = d.seekTime));
  }

  function play(id, _mode, { nav = true, at = 0 } = {}) {
    const t = BY_ID.get(id);
    if (!U.queue.includes(id)) { const i = U.queue.indexOf(U.now); U.queue.splice(i < 0 ? 0 : i, 0, id); } // a new talk goes where the current one is
    U.mode = "watch"; U.now = id;
    if (document.hidden && pairOk(t)) { // next talk while the phone is locked: the audio player keeps going
      bgAudio = false; loadPair(t); audio.play().catch(() => {});
    } else if (document.hidden && t.a) {
      loadMedia(t, "watch");
      bgAudio = true; audio.src = t.a; audio.dataset.id = t.id; audio.playbackRate = rate;
      audio.play().catch(() => {});
    } else {
      bgAudio = false;
      if (t.h || t.a) { loadMedia(t, "watch", { autoplay: true, at }); if (!pairOk(t)) unlockAudio(t); } // inside your tap → with sound
    }
    wantPlay = true;
    FEED = null;
    persist();
    if (!nav || location.hash === "#/talk/" + encodeURIComponent(id)) rerender();
    else location.hash = "#/talk/" + encodeURIComponent(id);
  }
  function playNextInQueue() {
    if (!U.queue.length) { toast("Queue is empty"); return; }
    // With the phone locked only talks that have audio can continue.
    const ups = upcoming();
    const next = document.hidden ? ups.find((id) => BY_ID.get(id)?.a) : ups[0];
    if (!next) { wantPlay = false; return; }
    play(next);
  }

  // ---------- actions ----------
  function toast(msg, undo) {
    const el = $("#toast");
    el.innerHTML = esc(msg) + (undo ? ' <button class="undo">Undo</button>' : "");
    el.hidden = false;
    if (undo) el.querySelector(".undo").onclick = (e) => { e.stopPropagation(); undo(); el.hidden = true; };
    clearTimeout(toast.t); toast.t = setTimeout(() => (el.hidden = true), undo ? 4000 : 1800);
  }
  // Change the queue, then offer Undo.
  function editQueue(next, msg) {
    const before = U.queue.slice();
    U.queue = next; persist(); softRefresh();
  }
  function updateBadge() { const c = $("#navQCount"); if (c) c.textContent = U.queue.length || ""; }

  function openSheet(id) {
    const t = BY_ID.get(id);
    const sh = $("#sheet");
    const opt = (act, icon, label, extra = "") => `<button class="opt" data-act="${act}" data-id="${esc(id)}" ${extra}>${icon}${label}</button>`;
    sh.innerHTML = `<div class="grab"></div>
      <div class="sheet-head">${thumb(t)}<div class="row-body"><div class="row-title">${esc(t.t)}</div>${durPill(t)}</div></div>
      ${opt("play", ICON.play, "Play")}
      ${opt("enqueue", ICON.queue, U.queue.includes(id) ? "Remove from queue" : "Add to queue")}
      ${opt("save", U.saved[id] ? ICON.heart : ICON.heartO, U.saved[id] ? "Remove from saved" : "Save")}
      ${opt("similar", ICON.similar, "More like this")}
      ${t.sp.map(([slug, name]) => `<button class="opt" data-act="go" data-href="#/speaker/${encodeURIComponent(slug)}">${ICON.person}More from ${esc(name)}</button>`).join("")}
      ${opt("toggle-watched", ICON.check, U.watched[id] ? "Mark as unwatched" : "Mark as watched")}`;
    sh.className = "sheet";
    sh.hidden = false; $("#sheetBackdrop").hidden = false;
  }
  function closeSheet() { const sh = $("#sheet"); sh.hidden = true; sh.className = "sheet"; $("#sheetBackdrop").hidden = true; }

  const ACTIONS = {
    talk: (el) => (location.hash = "#/talk/" + encodeURIComponent(el.dataset.id)),
    play: (el) => { const id = el.dataset.id; play(id, el.dataset.mode || U.mode, { at: id === U.now ? media().currentTime : 0 }); },
    toggle: () => { if (!U.now) return playNextInQueue(); const m = media(); if (m.paused) { wantPlay = true; m.play().catch(() => {}); } else { wantPlay = false; m.pause(); } },
    "desc-more": (el) => { const d = $("#desc"), open = d.classList.toggle("clamp") === false; el.textContent = open ? "See less" : "See more"; },
    "q-play": (el) => play(el.dataset.id, null, { nav: false }),
    seek: (el) => { const m = media(); m.currentTime = Math.max(0, m.currentTime + +el.dataset.s); },
    mute: () => { const m = media(); m.muted = !m.muted; },
    speed: () => { rate = RATES[(RATES.indexOf(rate) + 1) % RATES.length]; store.set("rate", rate); audio.playbackRate = video.playbackRate = rate; syncPlayer(); },
    cc: openCc,
    "cc-set": (el) => { ccLang = el.dataset.lang; store.set("cc", ccLang); applyCc(); },
    fullscreen: () => {
      if (document.fullscreenElement) return document.exitFullscreen();
      const box = $("#dockVideo");
      if (box.requestFullscreen && document.fullscreenEnabled) box.requestFullscreen();
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen(); // iPhone: Apple's full-screen player
    },
    replay: () => { const m = media(); m.currentTime = 0; m.play().catch(() => {}); },
    "set-mode": (el) => { const m = el.dataset.mode; if (U.now) play(U.now, m, { nav: false }); else { U.mode = m; persist(); rerender(); } },
    "open-now": () => U.now ? (location.hash = "#/talk/" + encodeURIComponent(U.now)) : U.queue.length && playNextInQueue(),
    next: playNextInQueue,
    stop: () => { U.now = null; wantPlay = false; clearMedia(video); clearMedia(audio); persist(); rerender(); },
    "play-next": (el) => { const id = el.dataset.id; if (id === U.now) return toast("Already playing"); if (!U.now) return play(id); editQueue([id, ...U.queue.filter((x) => x !== id)], "Plays next"); },
    enqueue: (el) => { const id = el.dataset.id; if (id === U.now) return toast("Already playing"); editQueue(U.queue.includes(id) ? U.queue.filter((x) => x !== id) : [...U.queue, id]); },
    "queue-all": (el) => { const ids = el.dataset.ids.split(",").filter((x) => x !== U.now); editQueue([...U.queue.filter((x) => !ids.includes(x)), ...ids], `${ids.length} talks queued`); },
    "queue-open": () => (queueOpen() ? closeSheet() : openQueue()), // the bar's queue button opens and closes it
    "sr-tab": (el) => { SR.tab = el.dataset.tab; refreshFiltered("search"); $("#view").scrollTop = 0; },
    "sheet-close": () => closeSheet(),
    save: (el) => {
      const id = el.dataset.id, was = U.saved[id];
      if (was) delete U.saved[id]; else U.saved[id] = Date.now();
      persist(); updateSavedUi(id);
    },
    similar: (el) => (location.hash = "#/similar/" + encodeURIComponent(el.dataset.id)),
    "toggle-watched": (el) => { const id = el.dataset.id; if (U.watched[id]) { delete U.watched[id]; persist(); } else markWatched(id); FEED = null; rerender(); },
    sheet: (el) => openSheet(el.dataset.id),
    go: (el) => (location.hash = el.dataset.href),
    back: () => (history.length > 1 ? history.back() : (location.hash = "#/home")),
    "q-up": (el) => { const i = +el.dataset.i; if (i > 0) { [U.queue[i - 1], U.queue[i]] = [U.queue[i], U.queue[i - 1]]; persist(); softRefresh(); } },
    "q-down": (el) => { const i = +el.dataset.i; if (i < U.queue.length - 1) { [U.queue[i + 1], U.queue[i]] = [U.queue[i], U.queue[i + 1]]; persist(); softRefresh(); } },
    "q-remove": (el) => {
      const id = el.dataset.id;
      if (id !== U.now) return editQueue(U.queue.filter((x) => x !== id));
      // Removing the talk that's playing: the next one in the list takes over (or playback stops).
      const next = upcoming()[0];
      U.queue = U.queue.filter((x) => x !== id);
      if (next) play(next, null, { nav: false }); else ACTIONS.stop();
    },
    "q-clear": () => editQueue([], "Queue cleared"),
    "clear-watched": () => { if (confirm("Clear your whole watch history?")) { U.watched = {}; persist(); rerender(); } },
    "clear-filters": (el) => { const f = FILTERS[el.dataset.key]; Object.assign(f, { len: "any", topic: "", views: "0" }); refreshFiltered(el.dataset.key); },
  };

  function refreshFiltered(key) {
    if (key === "search") { const q = $("#q"); renderSearch(q.value.trim(), [...TOPIC_COUNT].sort((a, b) => b[1] - a[1]).slice(0, 24)); }
    else rerender();
  }

  document.addEventListener("click", (e) => {
    if (e.target.closest(".q-handle")) return;
    const el = e.target.closest("[data-act]");
    if (!el || el.disabled) return;
    if (el.tagName === "A" && el.getAttribute("href")) return;
    const act = el.dataset.act;
    if (!ACTIONS[act]) return;
    e.preventDefault(); e.stopPropagation();
    if (el.closest("#sheet") && !queueOpen()) closeSheet();
    ACTIONS[act](el);
  });
  document.addEventListener("change", (e) => {
    const s = e.target.closest("select[data-filter]");
    if (!s) return;
    FILTERS[s.dataset.filter][s.dataset.name] = s.value;
    refreshFiltered(s.dataset.filter);
  });
  $("#sheetBackdrop").addEventListener("click", closeSheet);
  // Tapping a tab in the nav opens it at the top (and scrolls up if you're already there).
  $("#nav").addEventListener("click", (e) => {
    const a = e.target.closest(".nav a");
    if (!a) return;
    const target = a.getAttribute("href").slice(1);
    for (const k of [...scrollMemo.keys()]) if (k.split("?")[0] === target) scrollMemo.delete(k);
    if (location.hash.split("?")[0] === "#" + target) { e.preventDefault(); $("#view").scrollTo({ top: 0, behavior: "smooth" }); }
  });
  window.addEventListener("hashchange", () => { closeSheet(); route(); });

  // ---------- boot ----------
  loadData().then(() => { updateBadge(); route(); loadDescriptions().catch(() => {}); }).catch((err) => {
    $("#view").innerHTML = empty("Couldn't load talks", "Run fetch-talks.py first, then serve this folder. " + err.message);
  });
})();
