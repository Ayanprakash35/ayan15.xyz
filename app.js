(() => {
  const S = window.SITE, W = window.WEBSITES, C = window.COMPETITIONS;
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  ["#globe", "#foot-gh"].forEach((s) => ($(s).href = S.github));

  function hangerSVG(w, h) {
    // hook + wire triangle + bar with two clips; drawn in a w x h box, hook top at y=0
    const cx = w / 2, sw = Math.max(2.2, w / 60);
    return `<svg class="hanger" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
      <path d="M${cx - w * 0.07} ${h * 0.2} a${w * 0.07} ${w * 0.07} 0 1 1 ${w * 0.07} ${w * 0.07} v${h * 0.12}" stroke-width="${sw}"/>
      <path d="M${cx} ${h * 0.2 + w * 0.07 + h * 0.12} L${w * 0.06} ${h * 0.86} H${w * 0.94} Z" stroke-width="${sw}"/>
      <rect class="clip" x="${w * 0.09}" y="${h * 0.8}" width="${w * 0.07}" height="${h * 0.24}" rx="2"/>
      <rect class="clip" x="${w * 0.84}" y="${h * 0.8}" width="${w * 0.07}" height="${h * 0.24}" rx="2"/>
    </svg>`;
  }

  // ---------- competitions: one row each ----------
  const row = (name, side, chip, url) => {
    const li = el("li");
    li.innerHTML = `<a class="row" href="${url}" target="_blank" rel="noopener">
      <h3>${esc(name)}</h3><span class="row-side">${esc(side)}</span>${chip}<span class="row-go">${arrow}</span></a>`;
    return li;
  };
  C.forEach((c) => $("#comp-list").appendChild(row(c.name, c.when, `<span class="chip ${c.status}">${esc(c.result)}</span>`, c.url)));

  // ---------- the rack ----------
  const stage = $("#stage"), rack = $("#rack"), n = W.length, step = 360 / n;
  const items = [];
  const rod = el("div", "rod"); rack.appendChild(rod);
  for (let k = 0; k < 3; k++) rack.insertBefore(rack.querySelector(".rail").cloneNode(), rack.firstChild);

  W.forEach((w, i) => {
    const item = el("div", "item");
    const swing = el("div", "swing");
    const g = el(w.url ? "a" : "div", "garment");
    if (w.url) { g.href = w.url; g.target = "_blank"; g.rel = "noopener"; }
    g.setAttribute("aria-label", w.name);
    g.tabIndex = -1;
    g.innerHTML = `
      <div class="face front">
        <div class="shot${w.img ? "" : " type"}">${w.img ? `<img src="${w.img}" alt="" draggable="false">` : esc(w.name.split(" ")[0])}</div>
        ${w.url && !w.url.includes("github.com") ? '<span class="live">LIVE</span>' : ""}
        <div class="label"><b>${esc(w.name)}</b><span>${esc(w.tag.split(" · ")[0])}</span></div>
      </div>
      <div class="face back"><b>${esc(w.name)}</b></div>
      <div class="shade"></div>`;
    // the live layer: a scene drawn in the page, or a looping clip
    const shot = g.querySelector(".shot");
    let live = null;
    if (w.live && window.LIVE && window.LIVE[w.live]) {
      const scene = window.LIVE[w.live](shot), box = shot.lastElementChild;
      live = { start() { box.classList.add("on"); scene.start(); }, stop() { box.classList.remove("on"); scene.stop(); } };
    } else if (w.video) {
      const v = document.createElement("video");
      Object.assign(v, { muted: true, loop: true, playsInline: true, preload: "none" });
      v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true");
      v.src = w.video;
      v.addEventListener("playing", () => v.classList.add("on"));
      shot.appendChild(v);
      live = { start() { v.play().catch(() => {}); }, stop() { v.pause(); v.classList.remove("on"); } };
    }
    swing.appendChild(el("div", "hwrap"));
    swing.appendChild(g);
    item.appendChild(swing);
    rack.appendChild(item);
    items.push({ item, swing, g, live, shade: g.querySelector(".shade"), phi: 0, dphi: 0, k: 38 + (i % 4) * 7, i });
  });

  let R = 600, cw = 280, eye = 0;
  function layout() {
    const sw = stage.clientWidth, sh = stage.clientHeight;
    const phone = sw < 600;
    cw = Math.round(Math.max(170, Math.min(phone ? 230 : 320, sw * (phone ? 0.56 : 0.21))));
    const ch = Math.round(cw * 0.74 + 44);
    const hh = Math.round(cw * 0.36);
    const gap = cw * (phone ? 0.12 : 0.2);
    R = Math.round((n * (cw + gap)) / (2 * Math.PI));
    const top = Math.max(110, Math.min(190, sh * 0.25));
    rack.style.top = top + "px";
    stage.style.perspectiveOrigin = `50% ${-Math.round(sh * 0.22)}px`;
    rack.querySelectorAll(".rail").forEach((rail, k) => {
      Object.assign(rail.style, { width: 2 * R + "px", height: 2 * R + "px", left: -R + "px", top: -R + "px", transform: `translateY(${(k - 1.5) * 1.4}px) rotateX(90deg)` });
    });
    rack.querySelectorAll(".spoke").forEach((s, k) => {
      Object.assign(s.style, { width: 2 * R + "px", left: -R + "px", top: "-2px", transform: `rotateX(90deg) rotateZ(${k * 90}deg)` });
    });
    Object.assign(rod.style, { position: "absolute", width: "7px", left: "-3.5px", height: "1200px", top: "-1200px", background: "#1d1d1d" });
    items.forEach(({ item, swing, g }, i) => {
      item.style.width = cw + "px";
      item.style.left = -cw / 2 + "px";
      item.style.transform = `rotateY(${i * step}deg) translateZ(${R}px)`;
      swing.querySelector(".hwrap").innerHTML = hangerSVG(cw, hh);
      g.style.height = ch + "px";
    });
    eye = top;
    render(true);
  }

  // physics state
  let theta = 0, vel = 0, target = 0, dragging = false, running = false, lastT = 0, prevVel = 0;
  let downX = 0, lastX = 0, moved = 0, lastMoveT = 0;
  let current = -1;

  const idxOf = (th) => ((Math.round(-th / step) % n) + n) % n;

  function render(force) {
    rack.style.transform = `translateZ(${-R}px) rotateY(${theta}deg)`;
    const idx = idxOf(theta);
    items.forEach((o) => {
      const rel = ((o.i * step + theta) % 360 + 540) % 360 - 180; // -180..180, 0 = front
      const f = Math.cos((rel * Math.PI) / 180);
      o.shade.style.opacity = (((1 - f) / 2) * 0.72).toFixed(3);
      const out = Math.min(16, (vel * vel) / 2600);
      o.swing.style.transform = `rotateZ(${o.phi.toFixed(2)}deg) rotateX(${out.toFixed(2)}deg)`;
      o.item.classList.toggle("is-front", o.i === idx);
      o.g.tabIndex = -1;
    });
    if (idx !== current || force) setNow(idx);
  }

  // only the card at the front plays, and only while the rack is on screen and has settled
  let onScreen = false, playing = null, liveT = 0;
  function syncLive() {
    clearTimeout(liveT);
    const want = onScreen && !reduced ? items[current] : null;
    if (playing && playing !== want) { playing.live && playing.live.stop(); playing = null; }
    if (want && want !== playing && want.live) liveT = setTimeout(() => { if (items[current] === want) { want.live.start(); playing = want; } }, 250);
  }
  if ("IntersectionObserver" in window) new IntersectionObserver((es) => { onScreen = es[es.length - 1].isIntersecting; syncLive(); }, { threshold: 0.2 }).observe(stage);
  document.addEventListener("visibilitychange", () => { onScreen = !document.hidden && stage.getBoundingClientRect().bottom > 0; syncLive(); });

  function setNow(idx) {
    current = idx;
    syncLive();
    const w = W[idx];
    $("#now-i").textContent = String(idx + 1).padStart(2, "0");
    $("#now-n").textContent = String(n).padStart(2, "0");
    $("#now-name").textContent = w.name;
    $("#now-blurb").textContent = w.blurb;
    const go = $("#now-go"), off = $("#now-off");
    if (w.url) {
      go.href = w.url; go.hidden = false; off.hidden = true;
      go.firstChild.textContent = w.url.includes("github.com") ? "See it on GitHub " : "Visit the site ";
    } else { go.hidden = true; off.hidden = false; }
  }

  function tick(t) {
    const dt = Math.min(0.033, (t - lastT) / 1000 || 0.016);
    lastT = t;
    if (!dragging) {
      // spring to the snap target
      const k = 70, c = 2 * Math.sqrt(k) * 0.9;
      vel += (k * (target - theta) - c * vel) * dt;
      theta += vel * dt;
      if (reduced) { theta = target; vel = 0; }
    } else if (t - lastMoveT > 60) {
      vel *= 0.85; // holding still while dragging
    }
    const acc = (vel - prevVel) / dt;
    prevVel = vel;
    let energy = Math.abs(vel) + Math.abs(target - theta) * 4;
    items.forEach((o) => {
      const force = reduced ? 0 : Math.max(-900, Math.min(900, acc)) * 0.055;
      o.dphi += (-o.k * o.phi - 2.2 * o.dphi + force) * dt;
      o.phi += o.dphi * dt;
      o.phi = Math.max(-22, Math.min(22, o.phi));
      energy += Math.abs(o.phi) + Math.abs(o.dphi) * 0.1;
    });
    render();
    if (dragging || energy > 0.02) requestAnimationFrame(tick);
    else { running = false; theta = target; vel = 0; render(); }
  }
  function kick() { if (!running) { running = true; lastT = performance.now(); requestAnimationFrame(tick); } }

  // pointer: drag to spin
  stage.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    dragging = true; moved = 0; downX = lastX = e.clientX; lastMoveT = performance.now(); vel = 0;
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp, { once: true });
    window.addEventListener("pointercancel", onUp, { once: true });
    kick();
  });
  function onMove(e) {
    const now = performance.now(), dx = e.clientX - lastX, dts = Math.max(1, now - lastMoveT) / 1000;
    lastX = e.clientX; lastMoveT = now; moved = Math.max(moved, Math.abs(e.clientX - downX));
    const d = (dx / R) * (180 / Math.PI) * 1.15;
    theta += d; target = theta;
    vel = vel * 0.6 + (d / dts) * 0.4;
  }
  function onUp() {
    dragging = false;
    window.removeEventListener("pointermove", onMove);
    const proj = theta + vel * 0.32;
    target = Math.round(proj / step) * step;
    kick();
  }
  // a drag must not open a site; a click on a side card spins to it
  stage.addEventListener("click", (e) => {
    const g = e.target.closest(".garment");
    if (moved > 6) { e.preventDefault(); return; }
    if (!g) return;
    const o = items.find((x) => x.g === g);
    if (o && o.i !== idxOf(target)) { e.preventDefault(); goTo(o.i); }
  }, true);

  function goTo(i) {
    // shortest way round
    const cur = target, want = -i * step;
    let d = ((want - cur) % 360 + 540) % 360 - 180;
    target = cur + d; kick();
  }
  const nudge = (dir) => { target = Math.round(target / step) * step - dir * step; kick(); };
  $("#prev").addEventListener("click", () => nudge(-1));
  $("#next").addEventListener("click", () => nudge(1));
  stage.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { nudge(1); e.preventDefault(); }
    else if (e.key === "ArrowLeft") { nudge(-1); e.preventDefault(); }
    else if (e.key === "Enter") { const w = W[idxOf(target)]; if (w.url) window.open(w.url, "_blank", "noopener"); }
  });
  // trackpad sideways swipe spins it; vertical scroll is left alone
  let wheelT;
  stage.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    theta -= e.deltaX * 0.06; target = theta; vel = -e.deltaX * 2; dragging = true; kick();
    clearTimeout(wheelT);
    wheelT = setTimeout(() => { dragging = false; target = Math.round((theta + vel * 0.15) / step) * step; kick(); }, 90);
  }, { passive: false });

  addEventListener("resize", () => { clearTimeout(layout.t); layout.t = setTimeout(layout, 120); });
  layout();

  // first time the rack comes into view it swings round to the first site
  if (!reduced && "IntersectionObserver" in window) {
    theta = target = step * 2.5; render(true);
    const io = new IntersectionObserver((es) => {
      if (es.some((x) => x.isIntersecting)) { target = 0; vel = -40; kick(); io.disconnect(); }
    }, { threshold: 0.35 });
    io.observe(stage);
  }

  document.documentElement.classList.add("ready");
  window.__rack = { get theta() { return theta; }, goTo, items, layout };
})();
