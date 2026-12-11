// Live previews for the rack cards. Each scene draws into a card's picture area and only runs
// while that card is at the front. Video cards are handled in app.js.
(() => {
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };

  // ---------- Open Glow: a Mac screen whose edges glow in the cover's colours, on the beat ----------
  function openglow(root) {
    const PALETTES = [
      ["#ff7a2f", "#e04ca8"], // orange to pink
      ["#2fd47a", "#5b5cf0"], // green to violet-blue
      ["#9fc0ff", "#c9a4ff"], // pale blue to lilac
    ];
    const BPM = 116, beat = 60 / BPM;
    const box = h("div", "lv lv-glow");
    box.innerHTML = `
      <div class="gl-colour"></div>
      <div class="gl-dark"></div>
      <i class="gl-notch"></i>
      <div class="gl-np">
        <span class="gl-art"></span>
        <span class="gl-txt"><b>Someone To You</b><span>BANNERS</span></span>
        <span class="gl-bars"><i></i><i></i><i></i><i></i></span>
      </div>`;
    root.appendChild(box);
    const colour = box.querySelector(".gl-colour"), dark = box.querySelector(".gl-dark");
    const art = box.querySelector(".gl-art"), bars = [...box.querySelectorAll(".gl-bars i")];
    let raf = 0, t0 = 0;
    const setPalette = (i) => {
      const [a, b] = PALETTES[i % PALETTES.length];
      colour.style.setProperty("--a", a); colour.style.setProperty("--b", b);
      art.style.background = `linear-gradient(135deg, ${a}, ${b})`;
    };
    function frame(now) {
      const t = (now - t0) / 1000;
      const nb = t / beat, inBeat = nb % 1;
      // kick on every beat, a softer hit on the off-beat
      const kick = Math.exp(-inBeat * 5.5);
      const off = Math.exp(-((inBeat + 0.5) % 1) * 9) * 0.35;
      const p = Math.min(1, 0.25 + kick * 0.75 + off);
      dark.style.inset = `${(15 - p * 10).toFixed(2)}px`;
      colour.style.opacity = (0.4 + p * 0.6).toFixed(3);
      colour.style.setProperty("--ang", `${(135 + Math.sin(t * 0.4) * 40).toFixed(1)}deg`);
      bars.forEach((b, i) => { b.style.transform = `scaleY(${(0.25 + Math.abs(Math.sin(t * (5 + i * 1.7) + i)) * 0.75 * (0.5 + kick * 0.5)).toFixed(3)})`; });
      // a new cover every 8 bars
      const pal = Math.floor(nb / 32);
      if (pal !== frame.pal) { frame.pal = pal; setPalette(pal); }
      raf = requestAnimationFrame(frame);
    }
    setPalette(0);
    return {
      start() { if (raf) return; t0 = performance.now(); frame.pal = -1; raf = requestAnimationFrame(frame); },
      stop() { cancelAnimationFrame(raf); raf = 0; },
    };
  }

  // ---------- OpenLyrics: word-by-word kinetic lyrics, using the app's own demo lines ----------
  // These are the lines OpenLyrics ships for its demo mode (written for the app, not from a song).
  const LINES = [
    "Every word lights up the moment it is sung",
    "Colors borrowed from the cover on the screen",
    "Angels floating by you, never in your way",
    "Even on the lock screen while the music plays",
    "OpenLyrics, word by word",
  ];
  const ICONS = {
    word: '<path d="M4 5h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H11l-5 4v-4H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" fill="currentColor"/>',
    lights: '<path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3zM9 18h6v1.5H9zM10 20.5h4V22h-4z" fill="currentColor"/><path d="M12 0v1.6M3.5 3.5l1.2 1.2M20.5 3.5l-1.2 1.2M0 10h1.6M22.4 10H24" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    music: '<path d="M9 18V5l12-2v13" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linejoin="round"/><circle cx="6" cy="18" r="3" fill="currentColor"/><circle cx="18" cy="16" r="3" fill="currentColor"/>',
    screen: '<rect x="2" y="4" width="20" height="13" rx="2" fill="currentColor"/><path d="M8 21h8M12 17v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    colors: '<circle cx="8" cy="9" r="5" fill="currentColor" opacity=".9"/><circle cx="16" cy="9" r="5" fill="currentColor" opacity=".6"/><circle cx="12" cy="16" r="5" fill="currentColor" opacity=".75"/>',
  };
  const WORD_COLOURS = ["#5fe3f0", "#ffb35c", "#ff6f9c", "#b48cff", "#7cf0a4"];
  function openlyrics(root) {
    const box = h("div", "lv lv-lyrics");
    box.innerHTML = `<div class="ly-stage"></div>
      <div class="ly-np"><span class="ly-art"></span><span><b>Word by Word</b><span>OpenLyrics Demo</span></span></div>`;
    root.appendChild(box);
    const stage = box.querySelector(".ly-stage");
    const PER = 0.42, GAP = 0.9; // seconds per word, pause between lines
    const timeline = []; let t = 0.3;
    LINES.forEach((line, li) => {
      line.split(" ").forEach((w, wi) => { timeline.push({ t, w, li, wi }); t += PER; });
      t += GAP;
    });
    const total = t + 0.6;
    let raf = 0, t0 = 0, shown = -1, row = null, rowCount = 0, colourI = 0;
    function show(k) {
      const { w, li, wi } = timeline[k];
      if (wi === 0) { stage.innerHTML = ""; rowCount = 0; row = null; }
      // three words to a row, rows stack and the oldest slides away
      if (!row || row.childElementCount >= 3) {
        if (stage.childElementCount >= 2) stage.firstElementChild.remove();
        [...stage.children].forEach((r) => r.classList.add("gone"));
        row = h("div", "ly-row"); stage.appendChild(row); rowCount++;
      }
      const key = w.toLowerCase().replace(/[^a-z]/g, "");
      const el = h("span", "ly-w");
      const c = WORD_COLOURS[colourI++ % WORD_COLOURS.length];
      el.style.setProperty("--c", c);
      const boxed = key === "lights" || key === "openlyrics" || (li === 1 && key === "cover") || (li === 3 && key === "music");
      if (boxed) el.classList.add("boxed");
      if (key.length <= 3 && !boxed) el.classList.add("small");
      const icon = ICONS[key] || (key === "sung" ? ICONS.music : null);
      el.innerHTML = (icon ? `<svg class="ly-ico" viewBox="0 0 24 24" aria-hidden="true">${icon}</svg>` : "") + `<span>${w}</span>`;
      row.querySelectorAll(".ly-w.cur").forEach((x) => x.classList.remove("cur"));
      el.classList.add("cur");
      row.appendChild(el);
    }
    function frame(now) {
      let tt = ((now - t0) / 1000) % total;
      if (tt < (frame.last || 0)) { shown = -1; stage.innerHTML = ""; row = null; }
      frame.last = tt;
      while (shown + 1 < timeline.length && timeline[shown + 1].t <= tt) show(++shown);
      raf = requestAnimationFrame(frame);
    }
    return {
      start() { if (raf) return; t0 = performance.now(); shown = -1; frame.last = 0; stage.innerHTML = ""; row = null; raf = requestAnimationFrame(frame); },
      stop() { cancelAnimationFrame(raf); raf = 0; },
    };
  }

  window.LIVE = { openglow, openlyrics };
})();
