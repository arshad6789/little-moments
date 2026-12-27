/*
 * Little Moments book.
 * A hardcover book in plain HTML and CSS 3D. Each page is a chain of narrow strips
 * hinged to one another, so it bends like paper as it turns.
 *
 * The turn is tied to a sideways scroll. Newer browsers do that in CSS alone, which is
 * why a downloaded book works even where scripts are blocked (phone file previews).
 * Older browsers with scripts are driven from the scroll event through the same keyframes.
 *
 * LittleFlipbook.mount(element, { pages: [url], title, board }) returns { destroy }.
 * LittleFlipbook.boardFrom(url) resolves to a cover colour that suits the first page.
 * LittleFlipbook.document({ pages: [{ src }], title, board, script, readUrl }) returns a whole file, in pieces.
 */
(function () {
  "use strict";

  var STRIPS = 10;

  // ---- the motion of one sheet ----
  // u is how far over the sheet is: 0 flat on the right, 0.5 upright, 1 flat on the left.
  // The outer edge leads on the way up and trails on the way down, whichever way the page is going.
  function half(u, f) { return u < 0.5 ? f(u) : 1 - f(1 - u); }
  function tipAt(u) { return -180 * half(u, function (v) { return 0.5 - 0.5 * Math.pow(1 - 2 * v, 1.6); }); }
  function rootAt(u) { return -180 * half(u, function (v) { return 0.5 * Math.pow(2 * v, 1.9); }); }
  function stripAt(u, k) { return rootAt(u) + ((tipAt(u) - rootAt(u)) / (STRIPS - 1)) * k; }
  /** Where the outer edge is, seen from above: 1 at the right, 0 at the binding, -1 at the left. */
  function edgeAt(u, rigid) {
    if (rigid) return Math.cos(Math.PI * u);
    for (var k = 0, x = 0; k < STRIPS; k++) x += Math.cos((stripAt(u, k) * Math.PI) / 180) / STRIPS;
    return x;
  }
  function over(x, rigid) {
    for (var lo = 0, hi = 1, i = 0; i < 30; i++) { var m = (lo + hi) / 2; if (edgeAt(m, rigid) > x) lo = m; else hi = m; }
    return lo;
  }
  /**
   * The edge stays under the finger. With one page on screen the sheet is out of sight once it is past
   * upright, so it lies down in the last stretch; going back, it is in view again almost at once.
   */
  function progress(t, single, rigid) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    if (!single) return over(1 - 2 * t, rigid);
    var meet = 0.9, u = over(1 - 1.15 * Math.min(t, meet), rigid);
    return t <= meet ? u : u + (1 - u) * Math.pow((t - meet) / (1 - meet), 1.3);
  }
  function r(v) { return Math.round(v * 1000) / 1000; }

  var STOPS = [0, 0.004, 0.012, 0.025, 0.045, 0.07, 0.1, 0.14, 0.19, 0.25, 0.32, 0.39, 0.46, 0.54, 0.61, 0.68, 0.75, 0.81, 0.86, 0.9, 0.93, 0.955, 0.975, 0.988, 0.996, 1];
  function frames(name, fn) {
    return "@keyframes " + name + "{" + STOPS.map(function (t) { return r(t * 100) + "%{" + fn(t) + "}"; }).join("") + "}";
  }
  /** How dark a strip is at a given angle, for a lamp above and to the left. */
  function frontShade(a) { return 0.5 * Math.pow(Math.sin((Math.min(90, -a) * Math.PI) / 180), 1.6); }
  function backShade(a) { return -a < 90 ? 0.42 : 0.42 * Math.pow(Math.sin((-a * Math.PI) / 180), 1.3); }

  function motion(scope, single) {
    var id = single ? "lb1" : "lb2", out = "", k;
    var sheet = function (t) { return progress(t, single, false); }, door = function (t) { return -180 * progress(t, single, true); };
    var place = function (t, angle) { return "transform:translateZ(calc(var(--z0) + (var(--z1) - var(--z0)) * " + r(t) + ")) rotateY(" + r(angle) + "deg)"; };
    var use = function (selector, name, fn) { out += frames(id + name, fn) + scope + " " + selector + "{animation-name:" + id + name + "}"; };
    use(".lb-m", "root", function (t) { return place(t, rootAt(sheet(t))); });
    use(".lb-s .lb-s", "bend", function (t) { return "transform:rotateY(" + r((tipAt(sheet(t)) - rootAt(sheet(t))) / (STRIPS - 1)) + "deg)"; });
    use(".lb-m.lb-hard", "door", function (t) { return place(t, door(t)); });
    use(".lb-hard>.lb-f::after", "doorf", function (t) { return "opacity:" + r(frontShade(door(t)) * 0.9); });
    use(".lb-hard>.lb-v::after", "doorb", function (t) { return "opacity:" + r(backShade(door(t)) * 0.9); });
    use(".lb-cast", "cast", function (t) { return "opacity:" + r(Math.pow(Math.max(0, Math.cos((Math.PI / 2) * Math.min(1, t))), 0.8)); });
    for (k = 0; k < STRIPS; k++) {
      // Shade is worked out at both edges of the strip and blended across it, so the bend looks continuous.
      [["f::after", frontShade, -0.5], ["f::before", frontShade, 0.5], ["v::after", backShade, 0.5], ["v::before", backShade, -0.5]].forEach(function (x, j) {
        var at = Math.max(0, Math.min(STRIPS - 1, k + x[2]));
        use(".lb-s" + k + ">.lb-" + x[0], "s" + k + j, function (t) { return "opacity:" + r(x[1](stripAt(sheet(t), at))); });
      });
    }
    return out;
  }
  function css() { return RULES + motion(".lb-one", true) + motion(".lb-two", false); }

  // Fine wood grain, drawn by the browser from noise.
  var WOOD = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1200' height='800'%3E%3Cfilter id='w' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.0025 .09' numOctaves='4' seed='21' stitchTiles='stitch'/%3E%3CfeColorMatrix values='.42 0 0 0 .1 .27 0 0 0 .05 .18 0 0 0 .02 0 0 0 0 1'/%3E%3C/filter%3E%3Crect width='1200' height='800' filter='url(%23w)'/%3E%3C/svg%3E\")";
  var CLOTH = "repeating-linear-gradient(0deg,rgba(255,255,255,.055) 0 1px,transparent 1px 3px),repeating-linear-gradient(90deg,rgba(0,0,0,.07) 0 1px,transparent 1px 3px)";

  /** Two of these, one from each side, add up to a flat tone when they are equally strong. */
  function ramp(deg) { return "linear-gradient(" + deg + "deg,rgba(24,13,4,0),rgba(24,13,4,.31) 25%,rgba(24,13,4,.57) 50%,rgba(24,13,4,.79) 75%,#180d04)"; }

  var RULES =
    ".lb{position:relative;width:100%;height:100%;container-type:size;overflow:hidden;background:#4a3020 " + WOOD + " 50% 50%/1200px 800px;color:#fff6e6;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}" +
    ".lb::before{content:'';position:absolute;inset:0;background:radial-gradient(95% 75% at 34% 22%,rgba(255,214,158,.3),transparent 62%),radial-gradient(120% 100% at 50% 45%,transparent 45%,rgba(14,6,1,.6))}" +
    ".lb-scroll{--mode:1;--w:min(87cqw,(100cqh - 66px)/1.69);--h:calc(var(--w)*1.41417);--lift:.28;--fall:1.69;--top:calc(var(--w)*var(--lift) + max(0px,100cqh - 66px - var(--w)*var(--fall))*.28);--sw:calc(var(--w)/" + STRIPS + ");position:absolute;inset:0;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;overscroll-behavior-x:contain;scrollbar-width:none;outline:none;scroll-timeline:--lb x;-webkit-overflow-scrolling:touch}" +
    ".lb-scroll::-webkit-scrollbar{display:none}" +
    ".lb-scroll:focus-visible{box-shadow:inset 0 0 0 3px #ffe2a8}" +
    ".lb-track{position:relative;height:100%;width:calc(var(--n)*100cqw)}" +
    ".lb-stop{position:absolute;top:0;width:100cqw;height:100%;left:calc(var(--i)*100cqw);scroll-snap-align:start;scroll-snap-stop:always;pointer-events:none}" +
    ".lb-table{position:sticky;left:0;width:100cqw;height:100%;overflow:hidden;perspective:calc(var(--w)*7);perspective-origin:50% calc(var(--top) + var(--h)/2)}" +
    // the book lies on the table, tipped slightly away from the reader
    ".lb-book,.lb-slide,.lb-leaf,.lb-m,.lb-s{transform-style:preserve-3d}" +
    ".lb-book{position:absolute;left:calc((100cqw - var(--w))/2);top:var(--top);width:var(--w);height:var(--h);transform:rotateX(8deg)}" +
    ".lb-two{display:none}" +
    ".lb-slide,.lb-leaf,.lb-m{position:absolute;inset:0}" +
    ".lb-board{position:absolute;left:0;top:-7px;bottom:-7px;right:-8px;border-radius:2px 7px 7px 2px;background:" + CLOTH + ",var(--board);transform:translateZ(-3px);box-shadow:0 2px 3px rgba(0,0,0,.5),0 22px 34px rgba(0,0,0,.5),0 50px 80px rgba(0,0,0,.35)}" +
    ".lb-spine{position:absolute;left:-13px;width:15px;top:-7px;bottom:-7px;border-radius:6px 0 0 6px;transform:translateZ(-1px);background:linear-gradient(90deg,rgba(0,0,0,.5),rgba(255,255,255,.2) 45%,rgba(0,0,0,.35))," + CLOTH + ",var(--board);box-shadow:0 20px 30px rgba(0,0,0,.4)}" +
    ".lb-edge{position:absolute;top:1px;bottom:-1px;left:calc(100% - 1px);width:6px;transform-origin:0 50%;background:repeating-linear-gradient(90deg,#f6eedd 0 1px,#cdbf9f 1px 2px);border-radius:0 2px 2px 0}" +
    ".lb-foot{position:absolute;left:2px;right:0;top:calc(100% - 1px);height:5px;transform-origin:50% 0;background:repeating-linear-gradient(0deg,#f6eedd 0 1px,#cdbf9f 1px 2px);border-radius:0 0 2px 0}" +
    // faces
    ".lb-f,.lb-v{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;background-color:#f3ebdb;background-repeat:no-repeat}" +
    ".lb-v{transform:rotateY(180deg)}" +
    ".lb-f::after,.lb-v::after{content:'';position:absolute;inset:0;background:#180d04;opacity:0}" +
    // strips: each hangs from the one before it
    ".lb-s{position:absolute;top:0;left:0;width:var(--sw);height:100%;transform-origin:0 50%}" +
    ".lb-s .lb-s{left:100%}" +
    // A hair under full opacity makes each strip and its shade one surface. Otherwise Safari's engine shades the overlaps twice.
    ".lb-s>.lb-f,.lb-s>.lb-v{opacity:.998;right:-.8px;left:-.8px;background-size:var(--w) var(--h)}" +
    ".lb-s>.lb-f{background-position:calc(.8px - var(--k)*var(--sw)) 0}" +
    ".lb-s>.lb-v{background-position:calc((var(--k) - " + (STRIPS - 1) + ")*var(--sw) + .8px) 0}" +
    ".lb-s>.lb-v.lb-plain{background-image:linear-gradient(90deg,#efe5d2,#f5eee0);background-size:auto}" +
    // blended shade, darker at one edge or the other
    ".lb-s>.lb-f::before,.lb-s>.lb-v::before{content:'';position:absolute;inset:0;opacity:0;background:" + ramp(90) + "}" +
    ".lb-s>.lb-f::after,.lb-s>.lb-v::after{background:" + ramp(270) + "}" +
    // the dip into the binding
    ".lb-s0>.lb-f{box-shadow:inset calc(var(--sw)*.8) 0 calc(var(--sw)*.52) calc(var(--sw)*-.42) rgba(24,12,4,.62)}.lb-s0>.lb-v{box-shadow:inset calc(var(--sw)*-.8) 0 calc(var(--sw)*.52) calc(var(--sw)*-.42) rgba(24,12,4,.62)}" +
    ".lb-flat::before{content:'';position:absolute;inset:0}" +
    ".lb-rest{position:absolute;inset:0;transform:translateZ(.15px);backface-visibility:hidden;-webkit-backface-visibility:hidden;background-color:#f3ebdb;background-size:100% 100%}.lb-rest::before{content:'';position:absolute;inset:0;background:linear-gradient(90deg,rgba(24,12,4,.6),rgba(24,12,4,.28) 4%,rgba(24,12,4,.05) 8%,transparent 10%)}" +
    ".lb-rest.lb-over{transform:rotateY(180deg) translateZ(.15px)}.lb-rest.lb-over::before{transform:scaleX(-1)}" +
    ".lb-flat{position:absolute;inset:0;background-color:#f3ebdb;background-size:100% 100%;transform:translateZ(var(--z0,0px))}" +
    ".lb-flat::before{background:linear-gradient(90deg,rgba(24,12,4,.6),rgba(24,12,4,.28) 4%,rgba(24,12,4,.05) 8%,transparent 10%)}" +
    ".lb-cast{position:absolute;inset:0;transform:translateZ(calc(var(--z0,0px) + .3px));opacity:0;background:linear-gradient(90deg,rgba(16,8,2,.62),rgba(16,8,2,.3) 45%,rgba(16,8,2,.1))}" +
    // hard covers
    ".lb-hard{inset:-7px -8px -7px 0;transform-origin:0 50%}" +
    ".lb-hard>.lb-f,.lb-hard>.lb-v{background-color:var(--board);border-radius:2px 7px 7px 2px}" +
    ".lb-hard>.lb-f{background-size:100% 100%;box-shadow:inset 0 0 0 1px rgba(255,255,255,.16),inset -3px -3px 5px rgba(0,0,0,.28),inset 2px 2px 3px rgba(255,255,255,.2)}" +
    ".lb-hard>.lb-f::before{content:'';position:absolute;inset:0;border-radius:inherit;background:linear-gradient(90deg,rgba(0,0,0,.34),rgba(255,255,255,.2) 2.2%,rgba(0,0,0,.05) 4%,rgba(0,0,0,.34) 5.2%,rgba(255,255,255,.18) 6.4%,transparent 9%),linear-gradient(115deg,rgba(255,255,255,.2),transparent 34%)}" +
    ".lb-hard>.lb-v{border-radius:7px 2px 2px 7px}.lb-hard:not(.lb-end)>.lb-v{background-image:" + CLOTH + "}" +
    ".lb-hard>.lb-v>.lb-in{position:absolute;inset:7px 0 7px 8px;background-color:#f3ebdb;background-size:100% 100%;box-shadow:0 0 2px rgba(0,0,0,.4)}" +
    ".lb-in::before{content:'';position:absolute;inset:0;background:linear-gradient(270deg,rgba(24,12,4,.6),rgba(24,12,4,.18) 5%,transparent 18%)}" +
    ".lb-paste{background-image:radial-gradient(circle at 6px 6px,rgba(150,96,74,.34) 1.5px,transparent 2px),radial-gradient(circle at 17px 17px,rgba(150,96,74,.34) 1.5px,transparent 2px);background-size:22px 22px!important}" +
    // a back cover that closes: art on its outside
    ".lb-hard.lb-end>.lb-f{background-image:" + CLOTH + ";border-radius:2px 7px 7px 2px}.lb-hard.lb-end>.lb-f::before{background:none}" +
    ".lb-hard.lb-end>.lb-f>.lb-in{position:absolute;inset:7px 8px 7px 0;background-size:100% 100%;background-color:#f3ebdb}.lb-end>.lb-f>.lb-in::before{background:linear-gradient(90deg,rgba(24,12,4,.6),rgba(24,12,4,.18) 5%,transparent 18%)}" +
    ".lb-hard.lb-end>.lb-v{background-size:100% 100%;box-shadow:inset 0 0 0 1px rgba(255,255,255,.16),inset 3px -3px 5px rgba(0,0,0,.28)}" +
    // ---- motion ----
    ".lb-m,.lb-s,.lb-rest,.lb-f::after,.lb-v::after,.lb-s>.lb-f::before,.lb-s>.lb-v::before,.lb-cast,.lb-leaf,.lb-edge,.lb-foot,.lb-slide,.lb-hint{animation-duration:1s;animation-timing-function:linear;animation-fill-mode:both;animation-timeline:--lb;animation-range:var(--a) var(--b)}" +
    ".lb-m{transform-origin:0 50%}" +
    ".lb-hard>.lb-f::after,.lb-hard>.lb-v::after{border-radius:inherit}" +
    ".lb-rest{animation-name:lb-rest}@keyframes lb-rest{0%{opacity:1}.2%{opacity:0}100%{opacity:0}}.lb-rest.lb-over{animation-name:lb-landed}@keyframes lb-landed{0%{opacity:0}99.8%{opacity:0}100%{opacity:1}}" +
    ".lb-cast{animation-range:var(--ca) var(--a)}" +
    ".lb-leaf{animation-name:lb-near;animation-range:var(--va) var(--vb)}@keyframes lb-near{0%{visibility:hidden}.5%{visibility:visible}99.5%{visibility:visible}100%{visibility:hidden}}" +
    ".lb-edge{animation-name:lb-thin;animation-range:0% 100%}@keyframes lb-thin{0%{transform:scaleX(1)}100%{transform:scaleX(0)}}" +
    ".lb-foot{animation-name:lb-thinner;animation-range:0% 100%}@keyframes lb-thinner{0%{transform:scaleY(1)}100%{transform:scaleY(0)}}" +
    // Hidden, never display:none. Safari forgets the scroll-driven motion of a sheet that leaves the layout.
    ".lb-far,.lb-far *{visibility:hidden!important}" +
    // ---- reading aids ----
    ".lb-bar{position:absolute;left:0;right:0;bottom:max(14px,env(safe-area-inset-bottom));display:flex;justify-content:center;align-items:center;gap:4px;pointer-events:none;font:400 15px/1.4 Georgia,'Times New Roman',serif;text-shadow:0 1px 3px rgba(0,0,0,.7)}" +
    ".lb-bar button{pointer-events:auto;width:48px;height:44px;border:0;background:none;color:inherit;display:grid;place-items:center;cursor:pointer;border-radius:8px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.6))}.lb-bar button:disabled{opacity:.3}.lb-bar button:focus-visible{outline:2px solid #ffe2a8}" +
    ".lb-grip{position:absolute;left:0;top:0;bottom:70px;width:26px;touch-action:none}" +
    ".lb-count{min-width:12em;text-align:center;font-variant-numeric:tabular-nums}" +
    ".lb-hint{position:absolute;left:0;right:0;bottom:max(24px,env(safe-area-inset-bottom));margin:0;padding:0 20px;text-align:center;pointer-events:none;font:italic 400 18px/1.4 Georgia,'Times New Roman',serif;text-shadow:0 1px 3px rgba(0,0,0,.7);animation-name:lb-hint;animation-range:0% var(--first)}@keyframes lb-hint{0%{opacity:1}60%{opacity:0}100%{opacity:0;visibility:hidden}}" +
    ".lb-live .lb-hint{display:none}" +
    ".lb-help{display:none}" +
    // ---- a wide screen shows both pages ----
    "@container (min-aspect-ratio:1/1){.lb-scroll{--mode:2;--lift:.19;--fall:1.6;--w:min((100cqw - 60px)/2,(100cqh - 58px)/1.6)}.lb-table{perspective:calc(var(--w)*9)}.lb-book{transform:rotateX(5deg)}.lb-track{width:calc(var(--s)*100cqw)}.lb-one{display:none}.lb-two{display:block;left:50cqw}.lb-stop.lb-x{display:none}.lb-hint{animation-range:0% var(--second)}}" +
    ".lb-slide{animation-name:lb-slide;animation-range:0% 100%}" +
    ".lb-left{position:absolute;right:100%;top:-7px;bottom:-7px;width:calc(100% + 8px);border-radius:7px 2px 2px 7px;background:" + CLOTH + ",var(--board);transform:translateZ(-3px);box-shadow:0 2px 3px rgba(0,0,0,.5),0 22px 34px rgba(0,0,0,.5);opacity:0;animation:lb-show 1s linear both;animation-timeline:--lb;animation-range:0% var(--second)}@keyframes lb-show{0%,97%{opacity:0}100%{opacity:1}}" +
    ".lb-two .lb-board,.lb-two .lb-edge,.lb-two .lb-foot{animation:lb-gone 1s linear both;animation-timeline:--lb;animation-range:var(--lasta) 100%}@keyframes lb-gone{0%{opacity:1}3%{opacity:0}100%{opacity:0}}" +
    ".lb-two .lb-spine{animation:lb-over 1s linear both;animation-timeline:--lb;animation-range:var(--lasta) 100%}@keyframes lb-over{0%{transform:translateZ(-1px)}100%{transform:translate3d(11px,0,-1px) scaleX(-1)}}" +
    // ---- scripts driving older browsers ----
    ".lb-js .lb-m,.lb-js .lb-s,.lb-js .lb-rest,.lb-js .lb-f::after,.lb-js .lb-v::after,.lb-js .lb-s>.lb-f::before,.lb-js .lb-s>.lb-v::before,.lb-js .lb-cast,.lb-js .lb-edge,.lb-js .lb-foot,.lb-js .lb-slide,.lb-js .lb-hint,.lb-js .lb-left,.lb-js .lb-two .lb-spine,.lb-js .lb-two .lb-board{animation-timeline:auto;animation-play-state:paused;animation-delay:calc(var(--p,0)*-1s)}" +
    ".lb-js .lb-leaf{animation:none}" +
    // ---- no scripts and no scroll timelines: pages side by side, one per swipe ----
    "@supports not (animation-timeline:--lb){.lb:not(.lb-js) .lb-track{display:flex;width:max-content}.lb:not(.lb-js) .lb-table,.lb:not(.lb-js) .lb-book.lb-one{display:contents}.lb:not(.lb-js) .lb-two,.lb:not(.lb-js) .lb-board,.lb:not(.lb-js) .lb-spine,.lb:not(.lb-js) .lb-edge,.lb:not(.lb-js) .lb-foot,.lb:not(.lb-js) .lb-cast,.lb:not(.lb-js) .lb-stop,.lb:not(.lb-js) .lb-rest,.lb:not(.lb-js) .lb-v{display:none}" +
    ".lb:not(.lb-js) *,.lb:not(.lb-js) *::before,.lb:not(.lb-js) *::after{animation:none!important}.lb:not(.lb-js) .lb-leaf{position:relative;inset:auto;flex:none;width:100cqw;height:100%;scroll-snap-align:center;scroll-snap-stop:always}.lb:not(.lb-js) .lb-m,.lb:not(.lb-js) .lb-flat{inset:auto;left:calc((100cqw - var(--w))/2);top:calc((100cqh - var(--h))/2 - 20px);width:var(--w);height:var(--h);transform:none;box-shadow:0 10px 30px rgba(0,0,0,.5)}.lb:not(.lb-js) .lb-hint{display:none}" +
    ".lb:not(.lb-js) .lb-help{display:block;position:absolute;left:0;right:0;bottom:20px;margin:0;padding:0 20px;text-align:center;font:400 15px/1.4 Georgia,serif}.lb-help a{color:inherit}}";

  // ---- markup ----
  function pct(v) { return r(v * 100) + "%"; }
  function span(i, steps) { return "--a:" + pct(i / steps) + ";--b:" + pct((i + 1) / steps) + ";--ca:" + pct((i - 1) / steps) + ";--va:" + pct((i - 1.03) / steps) + ";--vb:" + pct((i + 2.03) / steps); }
  function strips(front, back, k) {
    return '<div class="lb-s lb-s' + k + '" style="--k:' + k + '"><b class="lb-f lb-p' + front + '"></b><b class="lb-v ' + (back < 0 ? "lb-plain" : "lb-p" + back) + '"></b>' + (k + 1 < STRIPS ? strips(front, back, k + 1) : "") + "</div>";
  }
  /** While a page lies still it is shown in one piece, so no joins can show. */
  function rest(front, back) { return '<b class="lb-rest lb-p' + front + '"></b>' + (back < 0 ? "" : '<b class="lb-rest lb-over lb-p' + back + '"></b>'); }
  function leaf(i, steps, inner, first) {
    var z = "--z0:" + r((steps - i) * 0.5 + 0.5) + "px;--z1:" + r(-(i * 0.5 + 0.5) * -1) + "px;";
    return '<div class="lb-leaf" data-i="' + i + '" style="' + z + span(i, steps) + '">' + inner + (first ? "" : '<b class="lb-cast"></b>') + "</div>";
  }

  function markup(o) {
    var n = o.count, name = esc(o.title || "Book"), i, out = "";
    var one = n - 1 || 1; // turns when pages are shown singly
    // Sheets have two sides: an odd page gets a blank facing the back cover.
    var sides = [];
    for (i = 0; i < n; i++) sides.push(i);
    if (n % 2) sides.splice(n - 1, 0, -1);
    var sheets = sides.length / 2;

    out += '<div class="lb-scroll" tabindex="0" role="region" aria-label="' + name + ', a book. Swipe or use the arrow keys to turn pages."><div class="lb-track" style="--n:' + n + ";--s:" + (sheets + 1) + '"><div class="lb-table">';
    out += '<div class="lb-book lb-one"><div class="lb-spine"></div><div class="lb-board"></div><div class="lb-foot"></div><div class="lb-edge"></div>';
    for (i = 0; i < n; i++) {
      if (i === n - 1) out += leaf(i, one, '<div class="lb-flat lb-p' + i + '" role="img" aria-label="Page ' + (i + 1) + '"></div>', n === 1);
      else if (i === 0) out += leaf(0, one, '<div class="lb-m lb-hard" role="img" aria-label="Cover"><b class="lb-f lb-p0"></b><b class="lb-v"><i class="lb-in lb-paste"></i></b></div>', true);
      else out += leaf(i, one, '<div class="lb-m" role="img" aria-label="Page ' + (i + 1) + '">' + strips(i, -1, 0) + rest(i, -1) + "</div>");
    }
    out += "</div>";
    out += '<div class="lb-book lb-two"><div class="lb-slide"><div class="lb-spine"></div><div class="lb-left"></div><div class="lb-board"></div><div class="lb-foot"></div><div class="lb-edge"></div>';
    for (i = 0; i < sheets; i++) {
      var f = sides[i * 2], b = sides[i * 2 + 1], inner;
      if (i === 0) inner = '<div class="lb-m lb-hard"><b class="lb-f lb-p0"></b><b class="lb-v"><i class="lb-in ' + (b < 0 ? "lb-paste" : "lb-p" + b) + '"></i></b></div>';
      else if (i === sheets - 1) inner = '<div class="lb-m lb-hard lb-end"><b class="lb-f"><i class="lb-in ' + (f < 0 ? "lb-paste" : "lb-p" + f) + '"></i></b><b class="lb-v lb-p' + b + '"></b></div>';
      else inner = '<div class="lb-m">' + strips(f, b, 0) + rest(f, b) + "</div>";
      out += leaf(i, sheets, inner, i === 0);
    }
    out += '</div></div><p class="lb-hint">Swipe to open the book</p></div>';
    for (i = 0; i < n; i++) out += '<i class="lb-stop' + (i > sheets ? " lb-x" : "") + '" style="--i:' + i + '"></i>';
    out += "</div></div>";
    var slide = "@keyframes lb-slide{0%{transform:translateX(calc(var(--w)*-.5))}" + pct(1 / sheets) + "{transform:none}" + (sheets > 2 ? pct(1 - 1 / sheets) + "{transform:none}" : "") + "100%{transform:translateX(calc(var(--w)*.5))}}";
    return { html: out, vars: "--board:" + (/^#[0-9a-f]{6}$/i.test(o.board || "") ? o.board : "#7d4238") + ";--first:" + pct(1 / one) + ";--second:" + pct(1 / sheets) + ";--lasta:" + pct(1 - 1 / sheets), slide: slide, one: one, sheets: sheets };
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function pageRule(scope, i, src) { return scope + ".lb-p" + i + "{background-image:url(" + src + ")}\n"; }

  /** The whole downloadable file. Pieces, so a long book is never one enormous string. */
  function documentParts(o) {
    var m = markup({ count: o.pages.length, title: o.title, board: o.board });
    var parts = ['<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<meta name="theme-color" content="#4a3222">\n<title>' + esc(o.title || "Book") + "</title>\n<style>\nhtml,body{margin:0;height:100%;overflow:hidden;background:#4a3222}\n.lb{height:100vh;height:100dvh}\n" + css() + m.slide + "\n"];
    o.pages.forEach(function (p, i) { parts.push(pageRule("", i, p.src)); });
    parts.push('</style>\n</head>\n<body>\n<main class="lb" style="' + m.vars + '" data-pages="' + o.pages.length + '">' + m.html +
      (o.readUrl ? '<p class="lb-help">Swipe for the next page. For pages that turn, <a href="' + esc(o.readUrl) + '">open this file here</a>.</p>' : "") +
      "</main>\n<script>" + String(o.script || "").replace(/<\/script/gi, "<\\/script") + "</script>\n<script>LittleFlipbook.drive(document.querySelector('.lb'))</script>\n</body>\n</html>\n");
    return parts;
  }

  // ---- behaviour, where scripts run ----
  function icon(d) { return '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>'; }

  function drive(root, options) {
    options = options || {};
    var box = root.querySelector(".lb-scroll"), n = Number(root.dataset.pages), sheets = Math.ceil(n / 2);
    var native = !!(window.CSS && CSS.supports && CSS.supports("animation-timeline: --lb"));
    if (!native || options.scripted) root.classList.add("lb-js");
    var js = root.classList.contains("lb-js");
    root.classList.add("lb-live");
    var bar = document.createElement("div");
    bar.className = "lb-bar";
    bar.innerHTML = '<button type="button" aria-label="Previous page">' + icon("M15 5l-7 7 7 7") + '</button><div class="lb-count" role="status"></div><button type="button" aria-label="Next page">' + icon("M9 5l7 7-7 7") + "</button>";
    root.appendChild(bar);
    var grip = document.createElement("div");
    grip.className = "lb-grip";
    root.appendChild(grip);
    var prev = bar.children[0], count = bar.children[1], next = bar.children[2];
    var page = 0, moving = 0, frame = 0, dead = false, sized = false;

    function two() { return getComputedStyle(box).getPropertyValue("--mode").trim() === "2"; }
    function steps() { return two() ? sheets : n - 1; }
    function wide() { return box.clientWidth || 1; }
    function at() { return box.scrollLeft / wide(); }
    /** Two-page view counts sheets; single view counts pages. */
    function toStep(p) { return two() ? Math.ceil(p / 2) : p; }

    function paint() {
      frame = 0;
      if (dead) return;
      var pos = at(), max = steps(), i = Math.round(pos), text;
      // Only the few sheets around the open one are kept in play, however long the book is.
      root.querySelectorAll(two() ? ".lb-two .lb-leaf" : ".lb-one .lb-leaf").forEach(function (l) {
        var k = Number(l.dataset.i), near = pos > k - 1.4 && pos < k + 2.4;
        l.classList.toggle("lb-far", !near);
        if (!near || !js) return;
        l.style.setProperty("--p", clamp(pos - k));
        var c = l.querySelector(".lb-cast");
        if (c) c.style.setProperty("--p", clamp(pos - k + 1));
      });
      if (js) {
        root.querySelectorAll(".lb-edge,.lb-foot,.lb-slide").forEach(function (e) { e.style.setProperty("--p", clamp(pos / max)); });
        root.querySelectorAll(".lb-left,.lb-hint").forEach(function (e) { e.style.setProperty("--p", clamp(pos)); });
        root.querySelectorAll(".lb-two .lb-board,.lb-two .lb-edge,.lb-two .lb-foot,.lb-two .lb-spine").forEach(function (e) { e.style.setProperty("--p", clamp(pos - max + 1)); });
      }
      var start = "ontouchstart" in window ? "Swipe or tap to open" : "Click or drag to open";
      if (i <= 0) text = start;
      else if (!two()) text = i + 1 + " of " + n;
      else if (i >= sheets) text = "Back cover";
      else text = i === sheets - 1 && n % 2 ? 2 * i + " of " + n : 2 * i + " and " + (2 * i + 1) + " of " + n;
      if (sized) page = two() ? (i <= 0 ? 0 : i >= sheets ? n - 1 : 2 * i - 1) : i;
      if (count.textContent !== text) count.textContent = text;
      prev.disabled = i <= 0;
      next.disabled = i >= max;
    }
    /** Stops just short of the end: some browsers won't rewind an animation that has finished. */
    function clamp(v) { return v < 0 ? 0 : v > 0.9999 ? 0.9999 : v; }
    function request() { if (!frame) frame = requestAnimationFrame(paint); }

    /** A steady, unhurried turn. Snapping is paused so it doesn't fight the movement. */
    function to(step) {
      step = Math.max(0, Math.min(steps(), step));
      var from = box.scrollLeft, goal = step * wide(), t0 = performance.now(), id = ++moving;
      if (Math.abs(goal - from) < 1) return;
      var ms = Math.min(1500, 950 * Math.max(0.35, Math.abs(goal - from) / wide()));
      box.style.scrollSnapType = "none";
      (function tick(now) {
        if (id !== moving || dead) return;
        var t = Math.min(1, Math.max(0, (now - t0) / ms)), e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        box.scrollLeft = from + (goal - from) * e;
        if (t < 1) requestAnimationFrame(tick); else { box.style.scrollSnapType = ""; box.scrollLeft = goal; }
      })(t0);
    }
    function turn(by) { to((by > 0 ? Math.floor(at() + 0.02) : Math.ceil(at() - 0.02)) + by); }

    // A mouse can take hold of a page too.
    var drag = null, dragged = 0;
    function down(e) {
      moving++;
      box.style.scrollSnapType = "";
      if (this !== grip && (e.pointerType !== "mouse" || e.button)) return;
      drag = { x: e.clientX, left: box.scrollLeft, last: e.clientX, v: 0, step: Math.round(at()) };
      dragged = 0;
      this.setPointerCapture(e.pointerId);
      box.style.scrollSnapType = "none";
    }
    function move(e) {
      if (!drag) return;
      var gain = two() ? 1.6 : 1;
      drag.v = drag.v * 0.6 + (e.clientX - drag.last) * 0.4;
      drag.last = e.clientX;
      dragged = Math.max(dragged, Math.abs(e.clientX - drag.x));
      box.scrollLeft = Math.max(drag.step - 1, Math.min(drag.step + 1, (drag.left - (e.clientX - drag.x) * gain) / wide())) * wide();
    }
    function up() {
      if (!drag) return;
      var d = drag, off = at() - d.step;
      drag = null;
      if (dragged < 5) { box.style.scrollSnapType = ""; return; }
      to(d.step + (off > 0.28 || (off > 0.04 && d.v < -3) ? 1 : off < -0.28 || (off < -0.04 && d.v > 3) ? -1 : 0));
    }
    function click(e) {
      if (dragged >= 5) { dragged = 0; return; }
      var b = box.getBoundingClientRect(), x = (e.clientX - b.left) / b.width;
      turn(x < (two() ? 0.5 : 0.3) ? -1 : 1);
    }
    function key(e) {
      if (e.key === " " && e.target.closest && e.target.closest("button,a,input")) return;
      if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") turn(1);
      else if (e.key === "ArrowLeft" || e.key === "PageUp") turn(-1);
      else if (e.key === "Home") to(0);
      else if (e.key === "End") to(steps());
      else return;
      e.preventDefault();
    }
    var keys = options.keys === "focus" ? root : window;
    box.addEventListener("scroll", request, { passive: true });
    [box, grip].forEach(function (el) {
      el.addEventListener("pointerdown", down);
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
      el.addEventListener("click", click);
    });
    grip.addEventListener("touchstart", function (e) { if (e.cancelable) e.preventDefault(); }, { passive: false });
    grip.addEventListener("touchend", function () { if (dragged < 5) turn(-1); });
    box.addEventListener("dragstart", function (e) { e.preventDefault(); });
    keys.addEventListener("keydown", key);
    prev.addEventListener("click", function () { turn(-1); });
    next.addEventListener("click", function () { turn(1); });
    // Turning the phone keeps the reader's place.
    var watch = new ResizeObserver(function () { sized = false; moving++; box.style.scrollSnapType = ""; box.scrollLeft = toStep(page) * wide(); requestAnimationFrame(function () { sized = true; paint(); }); });
    watch.observe(root);
    paint();
    return { destroy: function () { dead = true; moving++; watch.disconnect(); keys.removeEventListener("keydown", key); cancelAnimationFrame(frame); } };
  }

  /** A cloth colour for the covers, taken from the strongest colour on the front page. */
  function boardFrom(src) {
    return new Promise(function (resolve) {
      var img = new Image(), plain = "#5b4334";
      img.onerror = function () { resolve(plain); };
      img.onload = function () {
        try {
          var c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true });
          c.width = 24; c.height = 34;
          g.drawImage(img, 0, 0, 24, 34);
          var d = g.getImageData(0, 0, 24, 34).data, bins = [], i, b, best;
          for (i = 0; i < 18; i++) bins.push({ w: 0, x: 0, y: 0, s: 0 });
          for (i = 0; i < d.length; i += 4) {
            var R = d[i] / 255, G = d[i + 1] / 255, B = d[i + 2] / 255, hi = Math.max(R, G, B), lo = Math.min(R, G, B), c1 = hi - lo;
            if (c1 < 0.09) continue;
            var h = (hi === R ? ((G - B) / c1 + 6) % 6 : hi === G ? (B - R) / c1 + 2 : (R - G) / c1 + 4) / 6, a = h * 2 * Math.PI, w = c1 * c1;
            b = bins[Math.floor(h * 18) % 18];
            b.w += w; b.x += Math.cos(a) * w; b.y += Math.sin(a) * w; b.s += (c1 / hi) * w;
          }
          best = bins.reduce(function (m, x) { return x.w > m.w ? x : m; });
          if (best.w < 1.5) return resolve(plain);
          resolve(hex((Math.atan2(best.y, best.x) / (2 * Math.PI) + 1) % 1, Math.max(0.24, Math.min(0.42, best.s / best.w)), 0.33));
        } catch (e) { resolve(plain); }
      };
      img.src = src;
    });
  }
  function hex(h, s, l) {
    var a = s * Math.min(l, 1 - l);
    return "#" + [0, 8, 4].map(function (n) { var k = (n + h * 12) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0"); }).join("");
  }

  var serial = 0;
  function mount(el, o) {
    var id = "lb" + ++serial, m = markup({ count: o.pages.length, title: o.title, board: o.board });
    var style = document.createElement("style");
    style.textContent = css() + m.slide + o.pages.map(function (src, i) { return pageRule("." + id + " ", i, src); }).join("");
    el.innerHTML = '<div class="lb ' + id + '" style="' + m.vars + '" data-pages="' + o.pages.length + '">' + m.html + "</div>";
    el.appendChild(style);
    var live = drive(el.firstChild, o), root = el.firstChild;
    if (!o.board) boardFrom(o.pages[0]).then(function (c) { root.style.setProperty("--board", c); });
    return { destroy: function () { live.destroy(); el.innerHTML = ""; } };
  }

  var api = { mount: mount, drive: drive, document: documentParts, boardFrom: boardFrom };
  if (typeof window !== "undefined") window.LittleFlipbook = api;
  if (typeof module !== "undefined") module.exports = api;
})();
