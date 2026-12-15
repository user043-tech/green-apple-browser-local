const ENGINES = {
  duckduckgo: { name: "DuckDuckGo", url: "https://duckduckgo.com/?q=" },
  google:     { name: "Google",     url: "https://www.google.com/search?q=" },
  bing:       { name: "Bing",       url: "https://www.bing.com/search?q=" },
  ecosia:     { name: "Ecosia",     url: "https://www.ecosia.org/search?q=" }
};

let engine = "duckduckgo";
let nextId = 1;
let tabs = [];
let activeId = null;

const $ = (id) => document.getElementById(id);
const current = () => tabs.find(t => t.id === activeId);

function newTab(url = "") {
  const t = { id: nextId++, hist: [url], idx: 0 };
  tabs.push(t);
  activeId = t.id;
  render();
  $("addr").focus();
}

function closeTab(id) {
  const i = tabs.findIndex(t => t.id === id);
  if (i === -1) return;
  tabs.splice(i, 1);
  if (tabs.length === 0) return window.addEventListener("error", (e) => console.error("Green Apple:", e.message));
newTab();
  if (activeId === id) activeId = tabs[Math.max(0, i - 1)].id;
  render();
}

function activate(id) {
  activeId = id;
  render();
}

function navigate(url) {
  const t = current();
  t.hist = t.hist.slice(0, t.idx + 1);
  t.hist.push(url);
  t.idx = t.hist.length - 1;
  render();
}

// Eingabe → Adresse oder Suchanfrage
function toUrl(input) {
  const s = input.trim();
  if (!s) return "";
  if (/^https?:\/\//i.test(s)) return s;
  if (/^[^\s]+\.[a-z]{2,}(\/\S*)?$/i.test(s)) return "https://" + s;
  return ENGINES[engine].url + encodeURIComponent(s);
}

function titleFor(url) {
  if (!url) return "Neuer Tab";
  try {
    const u = new URL(url);
    if (u.hostname.includes("duckduckgo") || u.hostname.includes("google") ||
        u.hostname.includes("bing") || u.hostname.includes("ecosia")) {
      const q = u.searchParams.get("q");
      return q ? "Suche: " + q : u.hostname;
    }
    return u.hostname.replace(/^www\./, "");
  } catch { return url; }
}

function renderTabs() {
  const bar = $("tabs");
  bar.innerHTML = "";
  tabs.forEach(t => {
    const el = document.createElement("div");
    el.className = "tab" + (t.id === activeId ? " on" : "");
    el.setAttribute("role", "tab");
    el.setAttribute("aria-selected", t.id === activeId);
    el.tabIndex = 0;
    el.innerHTML = `<span class="tab-title"></span><button class="tab-close" aria-label="Tab schließen">✕</button>`;
    el.querySelector(".tab-title").textContent = titleFor(cur(t));
    el.addEventListener("click", (e) => {
      if (e.target.closest(".tab-close")) { closeTab(t.id); return; }
      activate(t.id);
    });
    el.addEventListener("keydown", (e) => { if (e.key === "Enter") activate(t.id); });
    bar.appendChild(el);
  });
  const add = document.createElement("button");
  add.className = "tab-new";
  add.textContent = "+";
  add.title = "Neuer Tab";
  add.setAttribute("aria-label", "Neuer Tab");
  add.onclick = () => window.addEventListener("error", (e) => console.error("Green Apple:", e.message));
newTab();
  bar.appendChild(add);
}

function renderNav() {
  const t = current();
  $("back").disabled = t.idx === 0;
  $("fwd").disabled = t.idx >= t.hist.length - 1;
  $("addr").value = cur(t) || "";
  $("engine").value = engine;
}

function renderView() {
  const t = current();
  const url = cur(t);
  const view = $("view");
  view.innerHTML = "";

  if (!url) {
    const home = document.createElement("div");
    home.className = "home";
    home.innerHTML = `
      <h1 class="brand">Green<span>Apple</span></h1>
      <form class="home-search" id="homeForm">
        <input id="homeInput" type="text" placeholder="Was möchtest du finden?" autocomplete="off" aria-label="Suchbegriff">
        <button type="submit">Suchen</button>
      </form>
      <div class="chips" role="group" aria-label="Suchmaschine wählen"></div>`;
    view.appendChild(home);

    const chips = home.querySelector(".chips");
    Object.entries(ENGINES).forEach(([key, e]) => {
      const b = document.createElement("button");
      b.className = "chip";
      b.textContent = e.name;
      b.setAttribute("aria-pressed", key === engine);
      b.onclick = () => { engine = key; render(); };
      chips.appendChild(b);
    });

    home.querySelector("#homeForm").onsubmit = (e) => {
      e.preventDefault();
      const v = home.querySelector("#homeInput").value;
      if (v.trim()) navigate(toUrl(v));
    };
    setTimeout(() => home.querySelector("#homeInput").focus(), 0);
    return;
  }

  const hint = document.createElement("div");
  hint.className = "hint";
  hint.innerHTML = `<span>Manche Seiten lassen sich hier nicht einbetten.</span>`;
  const open = document.createElement("a");
  open.href = url;
  open.target = "_blank";
  open.rel = "noopener noreferrer";
  open.textContent = "In neuem Tab öffnen ↗";
  hint.appendChild(open);
  view.appendChild(hint);

  const frame = document.createElement("iframe");
  frame.src = url;
  frame.title = titleFor(url);
  frame.referrerPolicy = "no-referrer";
  view.appendChild(frame);
}

function render() {
  renderTabs();
  renderNav();
  renderView();
}

// Ereignisse
$("back").onclick = () => { const t = current(); if (t.idx > 0) { t.idx--; render(); } };
$("fwd").onclick = () => { const t = current(); if (t.idx < t.hist.length - 1) { t.idx++; render(); } };
$("reload").onclick = () => {
  const f = document.querySelector("#view iframe");
  if (f) f.src = f.src; else render();
};
$("home").onclick = () => navigate("");
$("engine").onchange = (e) => { engine = e.target.value; render(); };
$("addr").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    const v = toUrl(e.target.value);
    if (v) navigate(v);
    e.target.blur();
  }
});

document.addEventListener("keydown", (e) => {
  if (!(e.ctrlKey || e.metaKey)) return;
  if (e.key.toLowerCase() === "t") { e.preventDefault(); newTab(); }
  if (e.key.toLowerCase() === "w") { e.preventDefault(); closeTab(activeId); }
  if (e.key.toLowerCase() === "l") { e.preventDefault(); $("addr").focus(); $("addr").select(); }
});

window.addEventListener("error", (e) => console.error("Green Apple:", e.message));
newTab();
