/* Present mode: shows a lesson as slides for projecting in class, without changing its markup.
   Slides are built automatically from the blocks (direct children) of each section:
   - a heading (h2, h3, .ide-group) starts a new slide;
   - every interactive block (exercise, quiz, stepper, code cell, IDE card…) gets a slide of its own, with
     · its intro: the heading and the short paragraph right before it (or the callout, before a code cell);
     · its follow-up: the short paragraphs that comment on it (those not ending in ":", which introduce what comes
       next) and the callouts right after it (except 🐞 .callout.bug, which starts a new topic). Those follow-up
       callouts start veiled (title only) and are revealed with a click or with →, so the class can guess first;
   - the remaining text is packed into as few slides as fit on the screen.
   Blocks are only hidden with CSS (never moved), so components and progress keep working.
   Read mode (the normal scrolling page) is the default; the mode and position are remembered per lesson. */
import { $, $$, esc, h } from "./dom.js";
import { LESSON, Progress } from "./progress.js";

const SOLID = ".hero, .exercise, .quiz, .stepper, .namer, .runnable, .ide-ex, .boxlab, .typex, .anatomy";
const HEADING = "h2, h3, .ide-group";
const COMPANION = ".namer-score, .anatomy-say";   // part of the interactive block right before it
const NOTE = ".callout:not(.bug)";                  // a callout that comments on the block before it
const SHORT = 300;   // characters: a paragraph this short can introduce or comment on an interactive block
const STATE_KEY = `course.present.${LESSON}`;
const ZOOM_KEY = "course.present.zoom";

const isSolid = el => el.matches(SOLID) || !!el.querySelector(SOLID);
const isHeading = el => el.matches(HEADING);
const isShortP = el => el.tagName === "P" && el.textContent.trim().length <= SHORT;
const endsWithColon = el => /:\s*$/.test(el.textContent);
/** Introduces `block`: a short paragraph, or a callout right before a demo code cell (an exercise stands on its own). */
const isLead = (el, block) => isShortP(el) || (el.matches(".callout") && block.matches(".runnable"));
const isFollowUp = el => el.matches(COMPANION) || el.matches(NOTE) || (isShortP(el) && !endsWithColon(el));
const skip = el => el.matches("script, .server-banner, .pv-crumb");

function load(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } }
function save(key, value) { localStorage.setItem(key, JSON.stringify(value)); }

/** Splits the article into groups of consecutive blocks. A "solid" group is always one slide. */
function collectGroups(article) {
  const groups = [];
  const addRun = (els, section) => {
    let cur = [], solid = null;   // solid: the interactive group still collecting its follow-up
    const flush = () => { if (cur.length) groups.push({ items: cur, solid: false, section, notes: [] }); cur = []; };
    for (const el of els) {
      if (skip(el)) continue;
      if (solid && isFollowUp(el)) {
        solid.items.push(el);
        if (el.matches(NOTE)) solid.notes.push(el);
        continue;
      }
      solid = null;
      if (isSolid(el)) {
        const intro = [];
        if (cur.length && isLead(cur.at(-1), el)) intro.unshift(cur.pop());
        while (cur.length && isHeading(cur.at(-1))) intro.unshift(cur.pop());
        flush();
        solid = { items: [...intro, el], solid: true, section, notes: [] };
        groups.push(solid);
      } else {
        if (isHeading(el)) flush();
        cur.push(el);
      }
    }
    flush();
  };
  let loose = [];
  for (const el of article.children) {
    if (el.tagName === "SECTION") { addRun(loose, null); loose = []; addRun([...el.children], el); }
    else loose.push(el);
  }
  addRun(loose, null);
  return groups;
}

/** Packs each non-solid group into slides no taller than `budget` (pixels on screen). */
function packSlides(groups, budget) {
  const slides = [];
  for (const { items, solid, section, notes } of groups) {
    if (solid) { slides.push({ blocks: items, section, notes }); continue; }
    const r = items.map(el => el.getBoundingClientRect());
    const n = items.length;
    for (let s = 0; s < n;) {
      let e = s + 1;
      while (e < n && r[e].bottom - r[s].top <= budget) e++;
      while (e < n && e - 1 > s && isHeading(items[e - 1])) e--;   // a heading never ends a slide…
      if (e < n && e - 1 === s && isHeading(items[s])) e++;        // …nor stays alone on it
      slides.push({ blocks: items.slice(s, e), section, notes: [] });
      s = e;
    }
  }
  return slides;
}

function sectionTitle(section) {
  const h2 = section && $("h2", section);
  if (!h2) return "Start";
  const num = $(".num", h2)?.textContent.trim();
  const name = h2.dataset.toc || h2.textContent.replace(/^\s*\d+\s*/, "").trim();
  return num ? `${num} · ${name}` : name;
}

function initPresent() {
  const article = $("article"), stage = $(".layout"), topbar = $(".topbar");
  if (!article || !stage || !$("article > section")) return;
  const body = document.body;

  const crumb = article.insertBefore(h(`<div class="pv-crumb" hidden></div>`), article.firstChild);
  const toggle = h(`<button class="tool pv-toggle" type="button"></button>`);
  topbar?.insertBefore(toggle, $(".tool", topbar));
  const bar = body.appendChild(h(`<nav class="pv-bar" aria-label="Slides">
    <div class="pv-line"><span></span></div>
    <button class="pv-btn pv-prev" type="button" title="Previous slide (←)">◀ <span>Previous</span></button>
    <select class="pv-sec" aria-label="Go to section"></select>
    <div class="pv-dots"></div>
    <span class="pv-count"></span>
    <span class="pv-spacer"></span>
    <button class="pv-btn pv-zoom pv-zout" type="button" title="Smaller text">A−</button>
    <button class="pv-btn pv-zoom pv-zin" type="button" title="Larger text">A+</button>
    <button class="pv-btn pv-fs" type="button" title="Full screen">⛶</button>
    <button class="pv-btn primary pv-next" type="button" title="Next slide (→)"><span>Next</span> ▶</button>
  </nav>`));
  const sel = $(".pv-sec", bar), dots = $(".pv-dots", bar);

  const groups = collectGroups(article);
  const blocks = groups.flatMap(g => g.items);
  let on = false, slides = [], idx = 0;
  const unveiled = new Set();   // follow-up callouts already revealed on the current slide

  /* ---- Zoom: fits the projector by default; A−/A+ override it (saved for every lesson). ---- */
  const autoZoom = () => Math.min(1.7, Math.max(1, Math.min(innerWidth / 1150, (innerHeight - 118) / 760)));
  const zoom = () => load(ZOOM_KEY, null) ?? autoZoom();
  const applyZoom = () => article.style.setProperty("--pz", zoom().toFixed(2));

  /** Measures every block in present-mode layout and rebuilds the slides. */
  function build() {
    applyZoom();
    body.classList.add("pv-all");
    crumb.hidden = false;
    const cs = getComputedStyle(stage);
    const budget = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)
      - crumb.getBoundingClientRect().height - 4;
    slides = packSlides(groups, budget);
    body.classList.remove("pv-all");

    const firsts = new Map();
    slides.forEach((s, i) => { if (!firsts.has(s.section)) firsts.set(s.section, i); });
    sel.innerHTML = [...firsts].map(([sec, i]) => `<option value="${i}">${esc(sectionTitle(sec))}</option>`).join("");
  }

  const slideOf = block => Math.max(0, slides.findIndex(s => s.blocks.includes(block)));
  const activities = s => s.blocks.flatMap(b => [b, ...$$("[data-activity]", b)]).filter(e => e.dataset.activity);

  function renderBar() {
    if (!on) return;
    const cur = slides[idx];
    const inSection = slides.map((s, i) => [s, i]).filter(([s]) => s.section === cur.section);
    dots.innerHTML = inSection.map(([s, i]) => {
      const acts = activities(s);
      const done = acts.length && acts.every(e => Progress.isDone(e.dataset.activity));
      return `<button type="button" data-i="${i}" class="${i === idx ? "on" : ""} ${done ? "done" : ""}" title="Slide ${i + 1}"></button>`;
    }).join("");
    sel.value = String(slides.indexOf(inSection[0][0]));
    $(".pv-count", bar).textContent = `${idx + 1} / ${slides.length}`;
    $(".pv-line span", bar).style.width = `${100 * (idx + 1) / slides.length}%`;
    $(".pv-prev", bar).disabled = idx === 0;
    $(".pv-next", bar).disabled = idx === slides.length - 1;
  }

  /** how: "start" = follow-up callouts veiled, "end" = all revealed (coming back), "same" = keep them as they were. */
  function show(i, how = "start") {
    idx = Math.max(0, Math.min(slides.length - 1, i));
    const cur = slides[idx];
    if (how === "start") unveiled.clear();
    if (how === "end") cur.notes.forEach(n => unveiled.add(n));
    $$(".pv-veil", article).forEach(n => n.classList.remove("pv-veil"));
    cur.notes.forEach(n => n.classList.toggle("pv-veil", !unveiled.has(n)));
    $$(".pv", article).forEach(e => e.classList.remove("pv", "pv-first"));
    cur.blocks.forEach(b => b.classList.add("pv"));
    cur.blocks[0].classList.add("pv-first");
    cur.section?.classList.add("pv");
    body.classList.toggle("pv-cover", cur.blocks[0].matches(".hero"));
    crumb.hidden = !cur.section || cur.blocks[0].tagName === "H2";
    crumb.textContent = sectionTitle(cur.section);
    if (how !== "same") stage.scrollTop = 0;
    const f = document.activeElement;
    if (f && f !== body && f.checkVisibility && !f.checkVisibility()) f.blur();
    save(STATE_KEY, { on: true, at: blocks.indexOf(cur.blocks[0]) });
    renderBar();
  }

  function enter(anchor) {
    on = true;
    body.classList.add("present");
    toggle.textContent = "📖 Read mode";
    toggle.title = "Back to the scrolling page";
    build();
    show(slideOf(anchor));
  }

  function exit() {
    const first = slides[idx]?.blocks[0];
    on = false;
    body.classList.remove("present", "pv-cover");
    $$(".pv, .pv-veil", article).forEach(e => e.classList.remove("pv", "pv-first", "pv-veil"));
    crumb.hidden = true;
    toggle.textContent = "📽 Present";
    toggle.title = "Show the lesson as slides, for projecting in class";
    save(STATE_KEY, { on: false });
    first?.scrollIntoView({ block: "start", behavior: "instant" });
  }

  /** The block at the top of the screen in read mode. */
  const blockInView = () => blocks.find(b => b.getBoundingClientRect().bottom > 90) || blocks[0];

  function reveal(note) {
    unveiled.add(note);
    note.classList.remove("pv-veil");
    note.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  /** Next: first reveals the slide's veiled callouts one by one, then moves on. */
  function next() {
    const veiled = slides[idx].notes.find(n => n.classList.contains("pv-veil"));
    if (veiled) reveal(veiled); else if (idx < slides.length - 1) show(idx + 1);
  }
  const prev = () => { if (idx > 0) show(idx - 1, "end"); };
  const rebuild = () => { const anchor = slides[idx].blocks[0]; build(); show(slideOf(anchor), "same"); };

  toggle.onclick = () => (on ? exit() : enter(blockInView()));
  $(".pv-prev", bar).onclick = prev;
  $(".pv-next", bar).onclick = next;
  article.addEventListener("click", e => { const n = on && e.target.closest(".pv-veil"); if (n) reveal(n); });
  sel.onchange = () => show(+sel.value);
  dots.onclick = e => { const d = e.target.closest("button[data-i]"); if (d) show(+d.dataset.i); };
  const rezoom = d => {
    save(ZOOM_KEY, Math.round(Math.max(0.7, Math.min(2.5, zoom() + d)) * 10) / 10);
    rebuild();
  };
  $(".pv-zout", bar).onclick = () => rezoom(-0.1);
  $(".pv-zin", bar).onclick = () => rezoom(+0.1);
  $(".pv-fs", bar).onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();

  document.addEventListener("keydown", e => {
    if (!on || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const typing = e.target.closest?.("input, textarea, select, [contenteditable]");
    const k = e.key;
    let act = null;
    if (k === "PageDown" || (!typing && k === "ArrowRight")) act = next;      // PageUp/PageDown: presentation clickers
    else if (k === "PageUp" || (!typing && k === "ArrowLeft")) act = prev;
    else if (!typing && k === "Home") act = () => show(0);
    else if (!typing && k === "End") act = () => show(slides.length - 1);
    if (act) { e.preventDefault(); act(); }
  });

  let timer;
  addEventListener("resize", () => {
    if (!on) return;
    clearTimeout(timer);
    timer = setTimeout(rebuild, 150);
  });
  addEventListener("hashchange", () => {
    const t = on && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    const b = t && blocks.find(x => x.contains(t));
    if (b) show(slideOf(b));
  });
  document.addEventListener("course:progress", renderBar);

  const st = load(STATE_KEY, {});
  if (st.on) enter(blocks[st.at] || blocks[0]);
  else exit();
}

export { initPresent };
