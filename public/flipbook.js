/*
 * Little Moments flip book.
 * Plain JavaScript, no dependencies. It draws each page turn on a canvas by
 * folding the sheet along the line halfway between where the corner was and
 * where it is now, which is how paper behaves under a finger.
 *
 * LittleFlipbook.mount(element, { pages: [url, ...], title: "..." }) returns { destroy }.
 */
(function () {
  "use strict";

  var NONE = -2, BLANK = -1, RATIO = 1200 / 1697, PAPER = "#f6f0e4";

  var CSS =
    ".lfb{position:relative;width:100%;height:100%;overflow:hidden;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}" +
    ".lfb canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab;outline-offset:-4px}" +
    ".lfb canvas:active{cursor:grabbing}" +
    ".lfb-bar{position:absolute;left:0;right:0;bottom:max(10px,env(safe-area-inset-bottom));display:flex;justify-content:center;align-items:center;gap:6px;pointer-events:none}" +
    ".lfb-bar>*{pointer-events:auto}" +
    ".lfb-btn{width:44px;height:44px;border:0;border-radius:8px;background:rgba(253,250,243,.86);color:#35261c;display:grid;place-items:center;cursor:pointer;padding:0}" +
    ".lfb-btn:hover{background:#fdfaf3}.lfb-btn:disabled{opacity:.4;cursor:default}" +
    ".lfb-btn:focus-visible,.lfb canvas:focus-visible{outline:2px solid #35261c;outline-offset:2px}" +
    ".lfb-count{min-width:9.5em;text-align:center;padding:0 12px;height:44px;line-height:44px;border-radius:8px;background:rgba(253,250,243,.86);color:#35261c;font-size:16px;font-variant-numeric:tabular-nums}" +
    ".lfb-hint{position:absolute;left:0;right:0;top:max(12px,env(safe-area-inset-top));text-align:center;color:#35261c;font-size:15px;transition:opacity .5s;pointer-events:none;padding:0 16px}";

  function icon(d) {
    return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
  }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function mount(root, options) {
    var urls = options.pages.slice();
    // A leaf has two sides, so an odd page gets a blank one before the back cover.
    if (urls.length % 2) urls.splice(urls.length - 1, 0, null);
    var n = urls.length, leaves = n / 2;
    var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!document.getElementById("lfb-css")) {
      var style = document.createElement("style");
      style.id = "lfb-css";
      style.textContent = CSS;
      document.head.appendChild(style);
    }
    root.innerHTML = "";
    var box = document.createElement("div");
    box.className = "lfb";
    box.innerHTML =
      '<canvas tabindex="0" role="img"></canvas><div class="lfb-hint"></div>' +
      '<div class="lfb-bar"><button type="button" class="lfb-btn" data-go="-1" aria-label="Previous page">' + icon("M15 5l-7 7 7 7") + "</button>" +
      '<div class="lfb-count" role="status" aria-live="polite"></div>' +
      '<button type="button" class="lfb-btn" data-go="1" aria-label="Next page">' + icon("M9 5l7 7-7 7") + "</button>" +
      '<button type="button" class="lfb-btn" data-full aria-label="Full screen">' + icon("M8 4H4v4M16 4h4v4M8 20H4v-4M16 20h4v-4") + "</button></div>";
    root.appendChild(box);
    var canvas = box.querySelector("canvas"), ctx = canvas.getContext("2d");
    var count = box.querySelector(".lfb-count"), hint = box.querySelector(".lfb-hint");
    var prev = box.querySelector('[data-go="-1"]'), next = box.querySelector('[data-go="1"]'), full = box.querySelector("[data-full]");
    var fine = !window.matchMedia || window.matchMedia("(pointer: fine)").matches;
    hint.textContent = fine ? "Drag a corner, click a side, or use the arrow keys" : "Drag the page, or tap a side";
    if (!box.requestFullscreen) full.style.display = "none";
    canvas.setAttribute("aria-label", (options.title || "Book") + ". Use the left and right arrow keys to turn pages.");

    var images = urls.map(function (u) {
      if (!u) return null;
      var img = new Image();
      img.onload = request;
      img.src = u;
      return img;
    });

    // ---- layout ----
    var dpr = 1, vw = 0, vh = 0, W = 0, H = 0, single = false;
    var page = 0; // the page being read, counted from zero
    var turn = null, frame = 0, dead = false, touched = false;
    function k() { return Math.ceil(page / 2); } // leaves already turned, in two-page view

    function resize() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      vw = box.clientWidth; vh = box.clientHeight;
      if (!vw || !vh) return;
      var top = 44, roomH = Math.max(120, vh - top - 72), pad = vw < 600 ? 14 : 40;
      var one = Math.min(roomH, (vw - pad * 2) / RATIO), two = Math.min(roomH, (vw - pad * 2) / 2 / RATIO);
      single = two < one * 0.72;
      H = Math.floor(single ? one : two);
      W = Math.floor(H * RATIO);
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
      turn = null;
      label();
      request();
    }
    function originY() { return 44 + Math.max(0, (vh - 44 - 72 - H) / 2); }
    function shift(leaf) { return single ? -W / 2 : leaf <= 0 ? -W / 2 : leaf >= leaves ? W / 2 : 0; }
    function originX() {
      var s = shift(k());
      if (turn && !single && turn.kind !== "peek") {
        var t = clamp((1 - turn.P.x / W) / 2, 0, 1);
        s += (shift(k() + turn.dir) - s) * t;
      }
      return vw / 2 + s;
    }

    function label() {
      var text;
      if (single) text = "Page " + (page + 1) + " of " + n;
      else if (k() === 0) text = "Cover";
      else if (k() === leaves) text = "Back cover";
      else text = "Pages " + 2 * k() + " and " + (2 * k() + 1) + " of " + n;
      if (count.textContent !== text) count.textContent = text;
      prev.disabled = !can(-1);
      next.disabled = !can(1);
    }
    function can(dir) { return single ? page + dir >= 0 && page + dir < n : k() + dir >= 0 && k() + dir <= leaves; }

    // ---- drawing ----
    function request() { if (!frame && !dead) frame = requestAnimationFrame(tick); }

    function face(i, x, spine) {
      if (i === NONE) return;
      ctx.fillStyle = PAPER;
      ctx.fillRect(x, 0, W, H);
      var img = i >= 0 && images[i];
      if (img && img.complete && img.naturalWidth) {
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, x, 0, W, H);
      }
      if (!spine) return;
      // The page dips into the binding.
      var a = spine === "left" ? x : x + W, b = spine === "left" ? x + W * 0.16 : x + W * 0.84;
      var g = ctx.createLinearGradient(a, 0, b, 0);
      g.addColorStop(0, "rgba(30,18,8,.36)");
      g.addColorStop(0.12, "rgba(30,18,8,.16)");
      g.addColorStop(0.4, "rgba(30,18,8,.05)");
      g.addColorStop(1, "rgba(30,18,8,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, W, H);
    }
    /** The edges of the pages still to come, or already read. */
    function edges(side, leavesThere) {
      var c = Math.min(6, Math.ceil(leavesThere / 2));
      for (var i = c; i > 0; i--) {
        ctx.fillStyle = i % 2 ? "#e2d8c4" : "#f4ecdc";
        ctx.fillRect(side > 0 ? W + (i - 1) * 1.4 : -W - i * 1.4, i * 0.8, 1.6, H - i * 0.4);
      }
    }
    function cast(x, w) {
      ctx.save();
      ctx.shadowColor = "rgba(50,32,16,.42)";
      ctx.shadowBlur = 34 * dpr;
      ctx.shadowOffsetY = 14 * dpr;
      ctx.fillStyle = "#cbbd9f";
      ctx.fillRect(x + 2, 3, w - 4, H - 4);
      ctx.restore();
    }

    /** Keeps the part of a polygon on one side of the line through m with normal v. */
    function cut(poly, m, v, sign) {
      var out = [];
      for (var i = 0; i < poly.length; i++) {
        var a = poly[i], b = poly[(i + 1) % poly.length];
        var da = ((a.x - m.x) * v.x + (a.y - m.y) * v.y) * sign, db = ((b.x - m.x) * v.x + (b.y - m.y) * v.y) * sign;
        if (da >= 0) out.push(a);
        if ((da > 0 && db < 0) || (da < 0 && db > 0)) { var t = da / (da - db); out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }); }
      }
      return out;
    }
    function trace(poly) {
      ctx.beginPath();
      poly.forEach(function (p, i) { if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); });
      ctx.closePath();
    }

    /** Paper can't stretch: the corner stays within reach of both ends of the spine. */
    function hold(p, cy) {
      var dx = p.x, dy = p.y - cy, d = Math.hypot(dx, dy);
      if (d > W) { p = { x: (dx / d) * W, y: cy + (dy / d) * W }; }
      var far = H - cy, r = Math.hypot(W, H);
      dx = p.x; dy = p.y - far; d = Math.hypot(dx, dy);
      if (d > r) p = { x: (dx / d) * r, y: far + (dy / d) * r };
      return p;
    }

    function drawTurn(t) {
      var s = t.dir, cy = t.cy, x0 = s > 0 ? 0 : -W;
      var P0 = hold(t.P, cy);
      var C = { x: s * W, y: cy }, P = { x: s * P0.x, y: P0.y };
      var spine = s > 0 ? "left" : "right";
      var dx = C.x - P.x, dy = C.y - P.y, dist = Math.hypot(dx, dy);
      if (dist < 0.75) { face(t.front, x0, spine); return; }
      face(t.under, x0, spine);
      var m = { x: (C.x + P.x) / 2, y: (C.y + P.y) / 2 }, v = { x: dx / dist, y: dy / dist };
      var sheet = [{ x: x0, y: 0 }, { x: x0 + W, y: 0 }, { x: x0 + W, y: H }, { x: x0, y: H }];
      var lifted = cut(sheet, m, v, 1), flat = cut(sheet, m, v, -1);

      // Shade on the page underneath, close to the fold.
      if (lifted.length > 2 && t.under !== NONE) {
        var reach = Math.min(dist * 0.42, W * 0.3);
        ctx.save();
        trace(lifted); ctx.clip();
        var g = ctx.createLinearGradient(m.x, m.y, m.x + v.x * reach, m.y + v.y * reach);
        g.addColorStop(0, "rgba(28,16,8,.5)"); g.addColorStop(0.4, "rgba(28,16,8,.2)"); g.addColorStop(1, "rgba(28,16,8,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x0, 0, W, H);
        ctx.restore();
      }
      // The part of the sheet still lying flat.
      if (flat.length > 2) {
        if (t.under === NONE) {
          ctx.save();
          ctx.shadowColor = "rgba(50,32,16,.42)"; ctx.shadowBlur = 34 * dpr; ctx.shadowOffsetY = 14 * dpr;
          ctx.fillStyle = PAPER;
          trace(flat); ctx.fill();
          ctx.restore();
        }
        ctx.save();
        trace(flat); ctx.clip();
        face(t.front, x0, spine);
        ctx.restore();
      }
      // The lifted part, mirrored across the fold.
      if (lifted.length > 2) {
        var c0 = m.x * v.x + m.y * v.y;
        var A = 1 - 2 * v.x * v.x, B = -2 * v.x * v.y, D = 1 - 2 * v.y * v.y, tx = 2 * c0 * v.x, ty = 2 * c0 * v.y;
        var flap = lifted.map(function (q) { return { x: A * q.x + B * q.y + tx, y: B * q.x + D * q.y + ty }; });
        ctx.save();
        ctx.shadowColor = "rgba(40,24,10,.45)";
        ctx.shadowBlur = clamp(dist * 0.09, 4, 30) * dpr;
        ctx.shadowOffsetX = -s * clamp(dist * 0.02, 1, 8) * dpr;
        ctx.shadowOffsetY = 3 * dpr;
        ctx.fillStyle = PAPER;
        trace(flap); ctx.fill();
        ctx.restore();
        ctx.save();
        trace(flap); ctx.clip();
        ctx.save();
        // Image column u sits at x = edge - u on the sheet before it is mirrored.
        var edge = s > 0 ? W : 0;
        ctx.transform(-A, -B, B, D, A * edge + tx, B * edge + ty);
        face(t.back, 0, t.back === BLANK ? null : s > 0 ? "right" : "left");
        if (t.back === BLANK && images[t.front]) { ctx.globalAlpha = 0.09; ctx.scale(-1, 1); face(t.front, -W, null); }
        ctx.restore();
        var bend = clamp(dist * 0.5, 12, W * 0.75);
        var h = ctx.createLinearGradient(m.x, m.y, m.x - v.x * bend, m.y - v.y * bend);
        h.addColorStop(0, "rgba(30,18,8,.42)"); h.addColorStop(0.05, "rgba(30,18,8,.16)"); h.addColorStop(0.14, "rgba(255,255,255,.36)");
        h.addColorStop(0.32, "rgba(255,255,255,.06)"); h.addColorStop(0.62, "rgba(30,18,8,.12)"); h.addColorStop(1, "rgba(30,18,8,0)");
        ctx.fillStyle = h;
        ctx.fillRect(-W * 2.2, -H, W * 4.4, H * 3);
        ctx.restore();
      }
    }

    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);
      if (!W) return;
      ctx.translate(originX(), originY());
      var i = k(), t = turn;
      if (single) {
        cast(0, W);
        edges(1, n - page - 1);
        if (t) drawTurn(t); else face(page, 0, "left");
        return;
      }
      var L = i > 0, R = i < leaves;
      // The last sheet on a side has nothing under it, so it casts its own shadow while it lifts.
      var left = L && !(t && t.dir < 0 && t.under === NONE), right = R && !(t && t.dir > 0 && t.under === NONE);
      if (left && right) cast(-W, W * 2); else if (right) cast(0, W); else if (left) cast(-W, W);
      if (right) edges(1, leaves - i - (t && t.dir > 0 ? 1 : 0));
      if (left) edges(-1, i - (t && t.dir < 0 ? 1 : 0));
      if (!t) { if (L) face(2 * i - 1, -W, "right"); if (R) face(2 * i, 0, "left"); return; }
      if (t.dir > 0) { if (L) face(2 * i - 1, -W, "right"); } else if (R) face(2 * i, 0, "left");
      drawTurn(t);
    }

    function tick(now) {
      frame = 0;
      if (dead) return;
      var t = turn;
      if (t && t.run) {
        var q = clamp((now - t.run.t0) / t.run.ms, 0, 1), e = ease(q);
        t.P = { x: t.run.from.x + (t.run.to.x - t.run.from.x) * e, y: t.run.from.y + (t.run.to.y - t.run.from.y) * e + t.run.lift * Math.sin(Math.PI * e) };
        if (q >= 1) {
          var done = t.run.done;
          t.run = null;
          if (done) done();
        }
      }
      draw();
      if (turn && turn.run) request();
    }

    // ---- turning ----
    function start(dir, cy) {
      if (!can(dir)) return null;
      if (single) {
        // Going back, the previous sheet swings in from the left.
        var back = dir < 0, f = back ? page - 1 : page;
        return { dir: 1, step: dir, reverse: back, cy: cy, front: f, back: BLANK, under: f + 1, P: { x: back ? -W : W, y: cy } };
      }
      var i = k();
      return dir > 0
        ? { dir: 1, step: 1, cy: cy, front: 2 * i, back: 2 * i + 1, under: 2 * i + 2 < n ? 2 * i + 2 : NONE, P: { x: W, y: cy } }
        : { dir: -1, step: -1, cy: cy, front: 2 * i - 1, back: 2 * i - 2, under: 2 * i - 3 >= 0 ? 2 * i - 3 : NONE, P: { x: W, y: cy } };
    }
    function arrive(t) {
      if (single) page += t.step;
      else { var i = k() + t.step; page = i === 0 ? 0 : i === leaves ? n - 1 : 2 * i - 1; }
      turn = null;
      label();
      request();
    }
    function run(t, x, ms, lift, done) {
      t.run = { from: t.P, to: { x: x, y: t.cy }, t0: performance.now(), ms: ms, lift: lift * (t.cy ? -1 : 1), done: done };
      request();
    }
    function settle(t, finish) {
      var home = t.reverse ? -W : W, away = -home, to = finish ? away : home;
      if (calm) { if (finish) arrive(t); else { turn = null; request(); } return; }
      var far = Math.abs(t.P.x - to) / (2 * W);
      run(t, to, 260 + 620 * far, H * 0.13 * far, function () { if (finish) arrive(t); else { turn = null; } });
    }
    function go(dir) {
      if (turn && turn.kind !== "peek") { if (turn.run && turn.goal) arrive(turn); else turn = null; }
      if (turn) turn = null;
      var t = start(dir, H);
      if (!t) return;
      learned();
      t.goal = true;
      turn = t;
      settle(t, true);
    }
    function learned() { if (!touched) { touched = true; hint.style.opacity = "0"; } }

    // ---- pointer ----
    var hand = null;
    function local(e) {
      var r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left - originX(), y: e.clientY - r.top - originY() };
    }
    function sideOf(p) { return single ? (p.x < W * 0.35 ? -1 : 1) : p.x < 0 ? -1 : 1; }

    canvas.addEventListener("pointerdown", function (e) {
      if (e.button > 0 || hand || !e.isPrimary) return;
      if (turn && turn.kind !== "peek") { if (turn.goal) arrive(turn); else turn = null; }
      canvas.setPointerCapture(e.pointerId);
      hand = { id: e.pointerId, p: local(e), sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, at: performance.now(), v: 0, last: performance.now(), t: null };
    });
    canvas.addEventListener("pointermove", function (e) {
      if (!hand) { if (e.pointerType === "mouse") peek(local(e)); return; }
      if (e.pointerId !== hand.id) return;
      var now = performance.now(), dx = e.clientX - hand.sx, dy = e.clientY - hand.sy;
      hand.v = hand.v * 0.6 + ((e.clientX - hand.x) / Math.max(1, now - hand.last)) * 0.4;
      hand.x = e.clientX; hand.last = now;
      if (!hand.t) {
        if (Math.hypot(dx, dy) < 6) return;
        // The direction of the pull decides which way the page goes.
        var dir = dx < 0 ? 1 : -1;
        if (Math.abs(dy) > Math.abs(dx) * 2.5) return;
        var t = start(dir, hand.p.y < H / 2 ? 0 : H);
        if (!t) return;
        learned();
        hand.t = turn = t;
        var from = single ? W * 0.9 : Math.max(W * 0.9, t.dir * hand.p.x + W);
        hand.gain = (2 * W) / from;
        hand.base = t.P;
      }
      var t2 = hand.t;
      t2.P = { x: clamp(hand.base.x + dx * t2.dir * hand.gain, -W, W), y: hand.base.y + dy * 0.7 + (t2.cy ? -1 : 1) * Math.min(H * 0.05, Math.abs(dx) * 0.25) };
      request();
    });
    function release(e) {
      if (!hand || e.pointerId !== hand.id) return;
      var h = hand;
      hand = null;
      if (!h.t) {
        if (e.type === "pointerup" && performance.now() - h.at < 500 && Math.hypot(e.clientX - h.sx, e.clientY - h.sy) < 8) {
          var over = h.p.y > -20 && h.p.y < H + 20 && (single ? h.p.x > -20 && h.p.x < W + 20 : Math.abs(h.p.x) < W + 20);
          if (over) go(sideOf(h.p));
        }
        return;
      }
      // A pull across about a third of the page is enough, or a quick flick.
      var t = h.t, flick = performance.now() - h.last > 90 ? 0 : h.v * t.dir, finish = t.reverse ? t.P.x > -W * 0.35 || flick > 0.45 : t.P.x < W * 0.35 || flick < -0.45;
      if (t.reverse ? flick < -0.45 : flick > 0.45) finish = false;
      if (e.type === "pointercancel") finish = false;
      t.goal = finish;
      settle(t, finish);
    }
    canvas.addEventListener("pointerup", release);
    canvas.addEventListener("pointercancel", release);

    /** With a mouse, a corner lifts slightly to show that it can be turned. */
    function peek(p) {
      if (calm || (turn && turn.kind !== "peek")) return;
      var dir = p.x < (single ? W / 2 : 0) ? -1 : 1, edge = single ? (dir > 0 ? W - p.x : W) : W - Math.abs(p.x);
      var near = edge > -8 && edge < W * 0.16 && (p.y < H * 0.14 || p.y > H * 0.86) && p.y > -8 && p.y < H + 8;
      if (near && !turn && can(dir) && !(single && dir < 0)) {
        turn = start(dir, p.y < H / 2 ? 0 : H);
        turn.kind = "peek";
        turn.run = { from: turn.P, to: { x: W * 0.84, y: turn.cy ? H * 0.945 : H * 0.055 }, t0: performance.now(), ms: 240, lift: 0 };
        request();
      } else if (!near && turn && !turn.leaving) {
        turn.leaving = true;
        var t = turn;
        turn.run = { from: turn.P, to: { x: W, y: turn.cy }, t0: performance.now(), ms: 200, lift: 0, done: function () { if (turn === t) turn = null; } };
        request();
      }
    }
    canvas.addEventListener("pointerleave", function () { if (!hand) peek({ x: 0, y: -999 }); });

    // ---- buttons, keys, size ----
    prev.addEventListener("click", function () { go(-1); });
    next.addEventListener("click", function () { go(1); });
    full.addEventListener("click", function () { if (document.fullscreenElement) document.exitFullscreen(); else box.requestFullscreen().catch(function () {}); });
    function onKey(e) {
      if (e.key === "ArrowRight" || e.key === "PageDown") go(1);
      else if (e.key === "ArrowLeft" || e.key === "PageUp") go(-1);
      else if (e.key === "Home" || e.key === "End") { turn = null; page = e.key === "Home" ? 0 : n - 1; label(); request(); }
      else return;
      e.preventDefault();
    }
    var keys = options.keys === "focus" ? box : window;
    keys.addEventListener("keydown", onKey);
    var watch = new ResizeObserver(resize);
    watch.observe(box);
    resize();

    return {
      destroy: function () {
        dead = true;
        cancelAnimationFrame(frame);
        watch.disconnect();
        keys.removeEventListener("keydown", onKey);
        root.innerHTML = "";
      },
    };
  }

  window.LittleFlipbook = { mount: mount };
})();
