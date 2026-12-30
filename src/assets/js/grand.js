// Rays · "Grand" design (every page; most of it only acts on the homepage, src/index.njk)
// Everything here animates content that is already in the HTML: with scripts off, every section,
// every menu panel and every answer is still on the page.

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp01 = (n) => Math.min(1, Math.max(0, n));

const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();

// Hero lines rise once the display font is in, so they never reflow mid-move
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() =>
  requestAnimationFrame(() => document.body.classList.add("is-loaded")));
setTimeout(() => document.body.classList.add("is-loaded"), 1500);

// ---------- Nav: always visible; clear over the hero, solid once scrolled ----------
const nav = document.getElementById("g-nav");
const hero = document.querySelector("[data-hero]");
const setNav = () => {
  const y = window.scrollY;
  // at the top of the homepage the bar is clear with light text, so the photo runs up behind it; the solid bar
  // comes in as soon as you scroll. Pages without the hero (services, 404) have the solid bar from the top.
  const heroEnd = hero ? 24 : -1;
  nav.classList.toggle("is-on-dark", y < heroEnd);
  nav.classList.toggle("is-scrolled", y > heroEnd);
};

// highlight the link for the section in view
(() => {
  const links = [...nav.querySelectorAll(".g-nav__links a")];
  const targets = links.map((a) => document.getElementById(a.hash.slice(1))).filter(Boolean);
  const seen = new Set();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? seen.add(e.target.id) : seen.delete(e.target.id)));
    const current = targets.find((t) => seen.has(t.id));
    links.forEach((a) => (current && a.hash === `#${current.id}` ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  }, { rootMargin: "-45% 0px -50% 0px" });
  targets.forEach((t) => io.observe(t));
})();

// ---------- Mobile sheet ----------
(() => {
  const toggle = document.getElementById("g-toggle");
  const sheet = document.getElementById("g-sheet");
  let open = false;
  sheet.hidden = false;
  sheet.inert = true;
  const set = (v) => {
    open = v;
    sheet.classList.toggle("is-open", v);
    sheet.inert = !v;
    document.body.classList.toggle("sheet-open", v);
    toggle.setAttribute("aria-expanded", String(v));
    toggle.textContent = v ? "Close" : "Menu";
  };
  toggle.addEventListener("click", () => set(!open));
  sheet.addEventListener("click", (e) => { if (e.target.closest("a")) set(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && open) { set(false); toggle.focus(); } });
  window.matchMedia("(min-width: 901px)").addEventListener("change", (e) => { if (e.matches) set(false); });
})();

// ---------- Hero: the camera moves in on the mirror until the glass, and the video in it, is the whole screen ----------
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const paintHero = (() => {
  if (!hero) return () => {};
  const stage = hero.querySelector(".g-hero__stage");
  const scene = hero.querySelector(".g-hero__scene");
  const copy = hero.querySelector(".g-hero__copy");
  const video = hero.querySelector("video");
  let playing = false;
  return () => {
    const box = hero.getBoundingClientRect();
    const seen = box.bottom > 0;
    if (!reduce && seen !== playing) { // with reduced motion the mirror holds the poster
      playing = seen;
      seen ? video.play().catch(() => {}) : video.pause();
    }
    if (!seen) return;
    const p = reduce ? 0 : clamp01(-box.top / Math.max(1, hero.offsetHeight - stage.offsetHeight));
    const W = stage.clientWidth, H = stage.clientHeight;
    const w = scene.offsetWidth, h = scene.offsetHeight, x0 = scene.offsetLeft, y0 = scene.offsetTop;
    // the open part of the glass is 0.427 of the photo's width and 0.63 of its height; zoom until that covers the screen
    const zoom = Math.max(W / (0.427 * w), H / (0.63 * h)) * 1.02;
    const s = Math.pow(zoom, smooth(0, 0.82, p));
    const t = (s - 1) / (zoom - 1); // position follows the zoom, so it moves like a camera
    const x = mix(x0, W - w * zoom, t), y = mix(y0, H / 2 - 0.345 * h * zoom, t);
    stage.style.setProperty("--top-shade", 1 - smooth(0, 0.12, p));
    scene.style.transform = `translate(${x - x0}px, ${y - y0}px) scale(${s})`;
    // the video starts the size of the glass, dimmed like the photo, and ends the size of the screen
    const left = x0 + 0.523 * w, right = Math.min(W, x0 + w);
    const bh = Math.min(H, y0 + 0.93 * h), bw = Math.max(bh * 16 / 9, right - left);
    const vx = Math.min(mix((left + right - bw) / 2, 0, t), Math.max(0, x + 0.52 * w * s));
    const vw = Math.max(mix(bw, W, t), W - vx), vh = Math.max(mix(bh, H, t), Math.min(H, y + 0.93 * h * s));
    Object.assign(video.style, { left: `${vx}px`, width: `${vw}px`, height: `${vh}px`, filter: t < 1 ? `brightness(${mix(0.86, 1, t)})` : "" });
    // the words slide off to the left; on phones the growing photo pushes them down
    if (getComputedStyle(copy).position === "absolute") {
      copy.style.transform = `translateY(${Math.max(0, y + h * s - y0 - h)}px)`;
      copy.style.opacity = "";
    } else {
      copy.style.transform = `translateX(${-smooth(0, 0.3, p) * 75}vw)`;
      copy.style.opacity = 1 - smooth(0.04, 0.24, p);
    }
    copy.style.visibility = p > 0.5 ? "hidden" : "";
  };
})();

// ---------- Statements: words light up as they scroll through ----------
const wordBlocks = [...document.querySelectorAll("[data-words]")].map((el) => {
  const text = el.textContent.replace(/\s+/g, " ").trim();
  const sr = document.createElement("span");
  sr.className = "sr-only";
  sr.textContent = text;
  const visual = document.createElement("span");
  visual.setAttribute("aria-hidden", "true");
  const words = text.split(" ").map((w, n, all) => {
    const span = document.createElement("span");
    span.className = "w";
    span.textContent = w;
    visual.append(span, n < all.length - 1 ? " " : "");
    return span;
  });
  el.replaceChildren(sr, visual);
  return { el, words };
});
const paintWords = () => {
  const vh = window.innerHeight;
  wordBlocks.forEach(({ el, words }) => {
    const r = el.getBoundingClientRect();
    const p = reduce ? 1 : clamp01((vh * 0.85 - r.top) / (r.height + vh * 0.3));
    const lit = Math.round(p * words.length);
    words.forEach((w, n) => w.classList.toggle("on", n < lit));
  });
};

// ---------- Behind the clippers: the words slide out as the section scrolls up to the middle of the screen ----------
const behind = document.querySelector("[data-behind]");
const paintBehind = () => {
  if (!behind || reduce) return; // the words simply stand in place
  const r = behind.getBoundingClientRect();
  const vh = window.innerHeight;
  const p = clamp01(((vh - r.top) / ((vh + r.height) / 2)) * 1.12 - 0.12);
  behind.style.setProperty("--p", (p * p * (3 - 2 * p)).toFixed(4));
};

// ---------- One ground for the whole page: the ground of the section at the middle of the screen ----------
const root = document.documentElement;
const grounds = [...document.querySelectorAll("[data-ground]")];
let pageGround = null;
const paintGround = () => {
  const mid = window.innerHeight * 0.5;
  let ground = "light";
  for (const sec of grounds) {
    const r = sec.getBoundingClientRect();
    if (r.top <= mid && r.bottom > mid) { ground = sec.dataset.ground; break; }
  }
  // the footer may never reach the middle: at the very bottom of the page it takes over anyway
  if (window.scrollY >= root.scrollHeight - window.innerHeight - 2) ground = "dark";
  if (ground !== pageGround) {
    pageGround = ground;
    root.classList.toggle("g-dark", ground === "dark");
    root.classList.toggle("g-wall", ground === "wall");
  }
};

// one rAF-throttled scroll loop for everything scroll-driven
let queued = false;
const frame = () => { queued = false; setNav(); paintGround(); paintHero(); paintWords(); paintBehind(); };
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
window.addEventListener("scroll", queue, { passive: true });
window.addEventListener("resize", queue);
frame();
// the page now knows its ground: hand the colours over to it, and let later changes fade
root.classList.add("g-bg");
requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("g-bg-anim")));

// ---------- Map: plays its entrance once in view; legend and markers light each other ----------
(() => {
  const map = document.querySelector("[data-map]");
  if (!map) return;
  if (reduce || !("IntersectionObserver" in window)) map.classList.add("is-drawn");
  else {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      map.classList.add("is-drawn");
      io.disconnect();
    }, { threshold: 0.35 });
    io.observe(map);
  }
  const items = [...map.querySelectorAll(".g-map__legend li[data-mark]")];
  const marks = [...map.querySelectorAll(".gm-mark[data-mark]")];
  const hot = (id) => [...items, ...marks].forEach((el) => el.classList.toggle("is-hot", el.dataset.mark === id));
  [...items, ...marks].forEach((el) => {
    el.addEventListener("mouseenter", () => hot(el.dataset.mark));
    el.addEventListener("mouseleave", () => hot(null));
  });
})();

// ---------- Reveal on scroll (siblings stagger) ----------
(() => {
  const els = document.querySelectorAll(".g-sechead, .services__tabs, .services__body, .g-facts > div, .g-cta, .g-promise .g-kicker, .g-foot__hello");
  els.forEach((el) => {
    el.classList.add("g-rise");
    const sibs = [...el.parentElement.children].filter((c) => c.matches(el.tagName));
    if (sibs.length > 1) el.style.transitionDelay = `${sibs.indexOf(el) * 0.08}s`;
  });
  if (!("IntersectionObserver" in window) || reduce) return els.forEach((el) => el.classList.add("is-in"));
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("is-in");
    io.unobserve(e.target);
  }), { threshold: 0.12, rootMargin: "0px 0px -60px 0px" });
  els.forEach((el) => io.observe(el));
})();

// Services: tabs (WAI-ARIA tabs pattern, arrow keys move between them) and a
// cluster of circles that re-arranges for each category. Layouts come from
// src/_data/menuBubbles.json. On a change: circles not in the new layout
// shrink to nothing (staggered), circles in both glide and resize to their new
// spot, and new circles spring open in place one after another.
//
// For smoothness, every circle from every layout is built once up front (its
// photo decoded before the first animation) and then only shown, hidden or
// moved through CSS transforms; nothing is added to or removed from the page
// while a transition is running.
//
// Phones have no tabs: every service is listed (grand.css, "Services on
// phones") under one fixed cluster, the "all" layout. Only that cluster's
// photos are loaded, unless the screen later becomes wide enough for tabs.
(() => {
  const stage = document.querySelector("[data-bubbles]");
  const data = document.getElementById("services-bubbles");
  if (!stage || !data) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const layouts = JSON.parse(data.textContent);
  const tabs = [...document.querySelectorAll(".services__tab")];
  const panels = tabs.map((t) => document.getElementById(t.getAttribute("aria-controls")));
  const all = new Map(); // id -> element, for every circle in every layout
  let shown = new Set();
  let active = tabs[0].dataset.id;
  const PHONE = window.matchMedia("(max-width: 640px)"); // the same width as in grand.css
  const layoutId = () => (PHONE.matches ? "all" : active);

  // The HTML shows every panel (readable without JS). Phones keep it that way; wider screens treat them as tabs
  const setPanels = () => panels.forEach((p, n) => {
    p.hidden = !PHONE.matches && tabs[n].dataset.id !== active;
    p.classList.remove("is-entering");
    if (PHONE.matches) {
      p.removeAttribute("role");
      p.removeAttribute("aria-labelledby");
    } else {
      p.setAttribute("role", "tabpanel");
      p.setAttribute("aria-labelledby", tabs[n].id);
    }
  });
  setPanels();
  panels[0].parentElement.classList.add("is-ready");

  const make = (def) => {
    const el = document.createElement("div");
    el.className = "bubble is-hidden";
    const inner = document.createElement("div");
    inner.className = `bubble__in${def.tone ? ` bubble--${def.tone}` : ""}`;
    if (def.img) {
      const img = document.createElement("img");
      img.src = def.img;
      img.alt = "";
      if (def.pos) img.style.objectPosition = def.pos;
      inner.append(img);
    } else if (def.text) {
      const span = document.createElement("span");
      span.textContent = def.text;
      inner.append(span);
    }
    el.append(inner);
    return el;
  };
  const place = (el, def) => {
    el.style.setProperty("--x", def.x);
    el.style.setProperty("--y", def.y);
    el.style.setProperty("--d", def.d);
  };
  // circles open roughly from the top of the cluster down, like a pour
  const byHeight = (defs) => [...defs].sort((a, b) => a.y - b.y);

  // builds the circles this screen size can show; resolves once their photos are decoded
  const build = () => {
    const needed = PHONE.matches ? [layouts.all] : tabs.map((t) => layouts[t.dataset.id]);
    needed.flat().forEach((def) => {
      if (all.has(def.id)) return;
      const el = make(def);
      place(el, def);
      stage.append(el);
      all.set(def.id, el);
    });
    return Promise.all([...stage.querySelectorAll("img")].map((img) => img.decode().catch(() => {})));
  };
  const ready = build();

  // Works out the change and returns a function that starts it. Leaving and
  // gliding start straight away; the arrivals open when the returned function runs.
  const render = (id, { intro = false } = {}) => {
    const defs = layouts[id];
    const keep = new Set(defs.map((d) => d.id));

    let out = 0;
    shown.forEach((key) => {
      if (keep.has(key)) return;
      const el = all.get(key);
      el.style.setProperty("--pop-delay", `${out++ * 0.035}s`);
      el.classList.add("is-hidden");
    });

    const arriving = [];
    defs.forEach((def) => {
      const el = all.get(def.id);
      if (shown.has(def.id)) {
        el.style.setProperty("--delay", "0.1s");
        place(el, def);
      } else {
        // jump (hidden) to where it will open
        el.classList.add("is-placing");
        el.style.setProperty("--delay", "0s");
        place(el, def);
        arriving.push(def);
      }
    });
    shown = keep;

    void stage.offsetWidth; // commit the jumps before glides are allowed again
    arriving.forEach((def) => all.get(def.id).classList.remove("is-placing"));

    const start = intro ? 0 : 0.28;
    return () => byHeight(arriving).forEach((def, i) => {
      if (!shown.has(def.id)) return; // switched away again in the meantime
      const el = all.get(def.id);
      el.style.setProperty("--pop-delay", `${start + i * 0.06}s`);
      el.classList.remove("is-hidden");
    });
  };

  const showPanel = (next) => panels.forEach((p) => {
    const on = p === next;
    p.hidden = !on;
    p.classList.remove("is-entering");
    if (on && !reduce) { void p.offsetWidth; p.classList.add("is-entering"); }
  });

  const select = (tab) => {
    const id = tab.dataset.id;
    if (id === active) return;
    active = id;
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
    });
    showPanel(panels[tabs.indexOf(tab)]);
    requestAnimationFrame(render(id));
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => select(tab));
    tab.addEventListener("keydown", (e) => {
      const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!dir) return;
      e.preventDefault();
      const next = tabs[(i + dir + tabs.length) % tabs.length];
      next.focus();
      select(next);
    });
  });

  // turning a tablet or resizing the window can cross the phone width
  PHONE.addEventListener("change", () => {
    setPanels();
    build().then(() => { if (introPlayed) requestAnimationFrame(render(layoutId())); });
  });

  // first cluster pours in once its photos are decoded and the section is in view
  let introPlayed = false;
  const inView = new Promise((resolve) => {
    if (!("IntersectionObserver" in window) || reduce) return resolve();
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      resolve();
    }, { threshold: 0.35 });
    io.observe(stage);
  });
  Promise.all([ready, inView]).then(() => {
    introPlayed = true;
    build().then(() => requestAnimationFrame(render(layoutId(), { intro: true })));
  });
})();

// Lookbook gallery: choosing a thumbnail grows its photo out of that
// thumbnail's exact position until it fills the stage.
//
// Rules that keep it glitch-free:
//  - only one transition runs at a time; requests made meanwhile are queued
//    (latest wins) and played the moment the current one lands, so the stage
//    is never left partly uncovered;
//  - a photo is decoded before it starts opening, so it never opens blank;
//  - exactly two slides are visible during a transition (outgoing below,
//    incoming above) and exactly one at rest.
(() => {
  const root = document.querySelector(".lookbook");
  if (!root) return;

  const slides = [...root.querySelectorAll(".lookbook__slide")];
  const thumbs = [...root.querySelectorAll(".lookbook__thumb")];
  const indexEl = document.getElementById("lookbook-index");
  const nameEl = document.getElementById("lookbook-name");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  // Each slide has a landscape photo (wide screens) and a portrait photo (upright screens).
  const portraitMQ = window.matchMedia("(orientation: portrait)");
  const titleOf = (i) => (portraitMQ.matches ? thumbs[i].dataset.titlePortrait : thumbs[i].dataset.title) || thumbs[i].dataset.title;

  const EASE_REVEAL = "cubic-bezier(0.77, 0, 0.18, 1)";
  const EASE_SETTLE = "cubic-bezier(0.16, 1, 0.3, 1)";
  const REVEAL_MS = 950;

  let current = 0;
  let busy = false;
  let queued = null;

  // Start fetching every gallery photo once the section is near.
  const preload = () => slides.forEach((s) => { s.querySelector("img").loading = "eager"; });
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { preload(); io.disconnect(); }
    }, { rootMargin: "800px 0px" });
    io.observe(root);
  } else {
    preload();
  }

  const ready = (img) => {
    img.loading = "eager";
    const decoded = img.decode ? img.decode().catch(() => {}) : Promise.resolve();
    const timeout = new Promise((r) => setTimeout(r, 2000));
    return Promise.race([decoded, timeout]);
  };

  const press = (i) => thumbs.forEach((t, n) => t.setAttribute("aria-pressed", String(n === i)));

  const setLabel = (i) => {
    indexEl.textContent = String(i + 1).padStart(2, "0");
    nameEl.classList.add("is-swapping");
    setTimeout(() => {
      nameEl.textContent = titleOf(i);
      nameEl.classList.remove("is-swapping");
    }, 180);
  };

  const rest = (i) => {
    slides.forEach((s, n) => {
      const on = n === i;
      s.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      s.classList.toggle("is-active", on);
      s.classList.remove("is-leaving");
      s.style.zIndex = on ? 1 : "";
      on ? s.removeAttribute("aria-hidden") : s.setAttribute("aria-hidden", "true");
    });
  };

  const transition = async (i) => {
    busy = true;
    const prev = slides[current];
    const next = slides[i];
    const nextImg = next.querySelector("img");

    await ready(nextImg);

    press(i);
    setLabel(i);
    current = i;

    if (reduceMotion || !next.animate) {
      rest(i);
    } else {
      prev.classList.add("is-leaving");
      prev.style.zIndex = 1;
      next.classList.add("is-active");
      next.style.zIndex = 2;
      next.removeAttribute("aria-hidden");

      // Clip starts exactly over the chosen thumbnail, then opens to the full stage.
      const st = root.getBoundingClientRect();
      const th = thumbs[i].getBoundingClientRect();
      const from = `inset(${th.top - st.top}px ${st.right - th.right}px ${st.bottom - th.bottom}px ${th.left - st.left}px)`;

      const reveal = next.animate(
        [{ clipPath: from }, { clipPath: "inset(0px 0px 0px 0px)" }],
        { duration: REVEAL_MS, easing: EASE_REVEAL, fill: "forwards" }
      );
      const zoom = nextImg.animate(
        [{ transform: "scale(1.3)" }, { transform: "scale(1)" }],
        { duration: REVEAL_MS + 450, easing: EASE_SETTLE, fill: "forwards" }
      );
      // clear finished animations so no stale animation state lingers on the photo
      zoom.finished.then(() => zoom.cancel()).catch(() => {});
      // the outgoing photo drifts back slightly, adding depth
      prev.querySelector("img").animate(
        [{ transform: "scale(1)" }, { transform: "scale(1.06)" }],
        { duration: REVEAL_MS, easing: EASE_REVEAL, fill: "forwards" }
      );

      await reveal.finished.catch(() => {});
      // Hide the outgoing photo; let the incoming photo's zoom finish settling.
      slides.forEach((s, n) => {
        if (n === i) return;
        s.getAnimations({ subtree: true }).forEach((a) => a.cancel());
        s.classList.remove("is-active", "is-leaving");
        s.style.zIndex = "";
        s.setAttribute("aria-hidden", "true");
      });
      next.style.zIndex = 1;
      reveal.cancel(); // its end state (fully open) is the slide's natural state
    }

    busy = false;
    if (queued !== null) {
      const q = queued;
      queued = null;
      if (q !== current) transition(q);
      else press(current);
    }
  };

  const request = (i) => {
    if (busy) {
      queued = i;
      press(i); // immediate feedback on the strip
      return;
    }
    if (i !== current) transition(i);
  };

  // Keep the label, alt text and button names in step with whichever photo set is showing.
  const syncOrientation = () => {
    slides.forEach((s) => {
      const img = s.querySelector("img");
      if (!img.dataset.altLandscape) img.dataset.altLandscape = img.alt;
      img.alt = portraitMQ.matches ? img.dataset.altPortrait : img.dataset.altLandscape;
    });
    thumbs.forEach((t, n) => t.setAttribute("aria-label", `Show photo ${n + 1}: ${titleOf(n)}`));
    nameEl.textContent = titleOf(current);
  };
  syncOrientation();
  portraitMQ.addEventListener("change", syncOrientation);

  rest(0);

  // Hover previews on desktop (with a short intent delay); click/tap everywhere.
  let hoverTimer;
  thumbs.forEach((thumb, i) => {
    thumb.addEventListener("click", () => { stopAuto(); request(i); });
    if (canHover) {
      thumb.addEventListener("mouseenter", () => {
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => { stopAuto(); request(i); }, 120);
      });
      thumb.addEventListener("mouseleave", () => clearTimeout(hoverTimer));
    }
    thumb.addEventListener("keydown", (e) => {
      const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!dir) return;
      e.preventDefault();
      const n = (i + dir + thumbs.length) % thumbs.length;
      thumbs[n].focus();
      stopAuto();
      request(n);
    });
  });

  // Gentle autoplay while the gallery is on screen, until the visitor takes over.
  let autoTimer = null;
  let autoEnabled = !reduceMotion;
  let inView = false;
  const tick = () => { if (!busy) request((current + 1) % slides.length); };
  const startAuto = () => { if (autoEnabled && inView && !document.hidden && !autoTimer) autoTimer = setInterval(tick, 4800); };
  const pauseAuto = () => { clearInterval(autoTimer); autoTimer = null; };
  function stopAuto() { autoEnabled = false; pauseAuto(); }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      inView ? startAuto() : pauseAuto();
    }, { threshold: 0.6 }).observe(root);
  }
  const strip = root.querySelector(".lookbook__strip");
  strip.addEventListener("mouseenter", pauseAuto);
  strip.addEventListener("mouseleave", startAuto);
  document.addEventListener("visibilitychange", () => (document.hidden ? pauseAuto() : startAuto()));
})();
