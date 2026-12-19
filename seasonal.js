/* Whit's Den seasonal touches.
   Christmas (lights around the screen + Christmas content): December only.
   Winter (falling snow): December through February.
   Preview any time with ?season=christmas, ?season=winter or ?season=off */
(function () {
  "use strict";
  var d = document.documentElement;
  var now = new Date();
  var m = now.getMonth();
  var season = "";
  if (m === 11) season = "christmas";
  else if (m === 0 || m === 1) season = "winter";
  try {
    var q = new URLSearchParams(location.search).get("season");
    if (q === "christmas" || q === "winter") season = q;
    else if (q === "off") season = "";
  } catch (e) {}
  if (!season) return;
  d.setAttribute("data-season", season);

  var reduce = false;
  try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  /* data-calm on <html> (set by the bedtime site): snow starts off, lights glow steadily instead of flickering */
  var calm = d.hasAttribute("data-calm");
  var lightsPaused = reduce || calm;
  try { if (!reduce && !calm) lightsPaused = localStorage.getItem("wd-lights-motion") === "off"; } catch (e) {}
  var snowOff = calm;
  try { var sv = localStorage.getItem("wd-snow"); snowOff = calm ? sv !== "on" : sv === "off"; } catch (e) {}

  var css = [
    ".wd-lights{position:fixed;top:0;left:0;z-index:2147483000;pointer-events:none}",
    ".wd-snow{position:fixed;inset:0;width:100%;height:100%;z-index:2147482000;pointer-events:none}",
    ".wd-snowbtn{position:fixed;left:12px;bottom:12px;z-index:2147483001;width:40px;height:40px;border-radius:50%;",
    "border:1px solid rgba(160,185,215,.6);background:rgba(15,25,45,.72);color:#e8f1fb;font-size:19px;line-height:1;",
    "cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;opacity:.8}",
    ".wd-snowbtn:hover,.wd-snowbtn:focus-visible{opacity:1;outline:2px solid #f5c542;outline-offset:2px}",
    ".wd-snowbtn[aria-pressed=false]{opacity:.55;text-decoration:line-through}",
    ".wd-lightsbtn{left:60px}",
    /* snowy pines (winter and Christmas) */
    ".wd-scene{display:flex;align-items:flex-end;justify-content:center;gap:clamp(.1rem,2.5vw,1.4rem);margin:-1.5rem 0 .5rem;position:relative;z-index:1}",
    ".wd-scene .wd-tree{margin:0}",
    ".wd-pine{width:clamp(70px,21vw,150px);height:auto;display:block;filter:drop-shadow(0 10px 16px rgba(0,0,0,.4))}",
    ".wd-pine.flip{transform:scaleX(-1)}",
    ".wd-night{margin:.6rem 0 0}.wd-stockings{width:min(56vw,300px);height:auto;border-radius:16px;box-shadow:0 8px 20px rgba(0,0,0,.45)}",
    /* garland divider (Christmas only) */
    ".wd-garland{text-align:center;margin:.2rem auto .6rem;padding:0 .6rem;pointer-events:none}",
    ".wd-garland img{display:block;margin:0 auto;width:min(100%,900px);height:auto;filter:drop-shadow(0 6px 10px rgba(0,0,0,.35))}",
    /* frost corner on cards and letters (Christmas only) */
    "html[data-season=christmas] .card{position:relative}",
    "html[data-season=christmas] .card::before,html[data-season=christmas] .relative.rounded-3xl.bg-stone-900::before{content:'';position:absolute;top:0;left:0;width:clamp(72px,24%,112px);aspect-ratio:420/452;background:url(/assets/frost-corner.webp) top left/contain no-repeat;pointer-events:none;z-index:1}",
    "html[data-season=christmas] .relative.rounded-3xl.bg-stone-900::before{z-index:0}",
    /* cabin art behind the inner-page headers and the top of the Den Files (winter + Christmas) */
    "html[data-season] .kits-hero,html[data-season] .plain-hero{background-image:linear-gradient(180deg,rgba(var(--bgrgb,12,10,9),.5),rgba(var(--bgrgb,12,10,9),.88)),url(/assets/winter-cabin-dusk.webp)!important;background-size:cover!important;background-position:center 55%!important}",
    "html[data-season][data-theme=night] .kits-hero,html[data-season][data-theme=night] .plain-hero{background-image:linear-gradient(180deg,rgba(12,10,9,.45),rgba(12,10,9,.88)),url(/assets/winter-cabin-night.webp)!important}",
    "html[data-season] .kits-hero::after{background:none!important}",
    "html[data-season] .min-h-screen.bg-stone-950{background-image:linear-gradient(180deg,rgba(12,10,9,.5),#0c0a09 560px),url(/assets/winter-cabin-night.webp);background-repeat:no-repeat;background-size:100% 560px,100% 560px;background-position:top center,top center}",
    "html[data-season] .min-h-screen.bg-stone-950{background-size:100% 560px,cover}",
    "html[data-season=christmas] img.wd-xmas-only{display:block}",
    "html[data-season=christmas] .wd-paper{isolation:isolate}",
    "html[data-season=christmas] .wd-paper::before{content:'';position:absolute;top:0;left:0;width:clamp(72px,22%,120px);aspect-ratio:420/452;background:url(/assets/frost-corner.webp) top left/contain no-repeat;pointer-events:none;z-index:-1;opacity:.9}"
  ].join("");
  var st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  function ready(fn) {
    if (document.body) fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }

  ready(function () {
    /* ---------- Snowy pines (winter + Christmas) with the Christmas tree between them in December ---------- */
    var xmas = season === "christmas";
    var pineImg = function (flip) {
      var im = document.createElement("img");
      im.className = "wd-pine" + (flip ? " flip" : "");
      im.src = "/assets/winter-pine.webp"; im.width = 426; im.height = 640;
      im.alt = ""; im.setAttribute("aria-hidden", "true"); im.loading = "lazy"; im.decoding = "async";
      return im;
    };
    var hero = document.querySelector(".hero");
    var scene = null;
    if (hero && hero.parentNode) {
      scene = document.createElement("div");
      scene.className = "wd-scene";
      scene.appendChild(pineImg(false));
      if (xmas) {
        var tw = document.createElement("div");
        tw.className = "wd-tree";
        tw.innerHTML = '<img src="/assets/christmas-tree.webp" width="240" height="360" alt="A decorated Christmas tree with lights, bows and a gold star" loading="lazy" decoding="async">';
        scene.appendChild(tw);
      }
      scene.appendChild(pineImg(true));
      hero.parentNode.insertBefore(scene, hero.nextSibling);
    }
    /* ---------- Bedtime site: pines (and the stockings in December) on the "Good night" step ---------- */
    var gn = document.querySelector('.step[data-step="5"] .big.center');
    if (gn) {
      var gs = document.createElement("div");
      gs.className = "wd-scene wd-night";
      gs.appendChild(pineImg(false));
      if (xmas) {
        var st5 = document.createElement("img");
        st5.className = "wd-stockings"; st5.src = "/assets/stockings-hearth.webp"; st5.width = 1200; st5.height = 800;
        st5.alt = "Stockings hung on a stone fireplace mantel by a warm fire"; st5.loading = "lazy"; st5.decoding = "async";
        gs.appendChild(st5);
      }
      gs.appendChild(pineImg(true));
      gn.parentNode.insertBefore(gs, gn.nextSibling);
    }
    /* ---------- Garland divider (Christmas only) ---------- */
    if (xmas) {
      var gw = document.createElement("div");
      gw.className = "wd-garland";
      gw.setAttribute("aria-hidden", "true");
      gw.innerHTML = '<img src="/assets/garland-strip.webp" width="1400" height="276" alt="" loading="lazy" decoding="async">';
      var rootEl = document.getElementById("root");
      var foot = document.querySelector(".site-footer");
      if (scene) scene.parentNode.insertBefore(gw, scene.nextSibling);
      else if (rootEl) rootEl.parentNode.insertBefore(gw, rootEl);
      else if (document.querySelector(".page-hero")) { var ph = document.querySelector(".page-hero"); ph.parentNode.insertBefore(gw, ph.nextSibling); }
      else if (document.querySelector(".app > .top")) { var tp = document.querySelector(".app > .top"); tp.parentNode.insertBefore(gw, tp.nextSibling); }
      else if (foot) foot.parentNode.insertBefore(gw, foot);
    }
    /* ---------- Christmas lights: a string all the way around the screen ---------- */
    if (xmas) {
      var lc = document.createElement("canvas");
      lc.className = "wd-lights";
      lc.setAttribute("aria-hidden", "true");
      var lx = lc.getContext("2d");
      if (lx) {
        document.body.appendChild(lc);
        var colors = ["#ff4d4d", "#ffc233", "#4dd16b", "#4da3ff", "#ff8a3d"];
        var LW = 0, LH = 0, pts = [], dpr = Math.min(window.devicePixelRatio || 1, 2);
        var pat = 0, prevPat = 0, fade = 1, nextSwitch = 0, startT = performance.now();
        var seeds = [];
        function build() {
          LW = window.innerWidth; LH = window.innerHeight;
          lc.width = LW * dpr; lc.height = LH * dpr;
          lc.style.width = LW + "px"; lc.style.height = LH + "px";
          lx.setTransform(dpr, 0, 0, dpr, 0, 0);
          var gap = LW < 600 ? 30 : 38, e = 7, list = [], t;
          var nx = Math.max(2, Math.round(LW / gap)), ny = Math.max(2, Math.round(LH / gap));
          for (t = 0; t < nx; t++) list.push([e + (LW - 2 * e) * t / nx, e, 0]);
          for (t = 0; t < ny; t++) list.push([LW - e, e + (LH - 2 * e) * t / ny, 1]);
          for (t = 0; t < nx; t++) list.push([LW - e - (LW - 2 * e) * t / nx, LH - e, 2]);
          for (t = 0; t < ny; t++) list.push([e, LH - e - (LH - 2 * e) * t / ny, 3]);
          pts = list;
          while (seeds.length < pts.length) seeds.push(Math.random() * 6.283);
        }
        /* brightness 0.2 to 1 for bulb i at time t, for each flicker pattern */
        function level(p, i, n, t) {
          var v;
          switch (p) {
            case 0: /* gentle random twinkle */
              v = 0.62 + 0.38 * Math.sin(t * 2.6 + seeds[i] * 3); break;
            case 1: /* light chases around the string */
              v = 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(t * 3.2 - i * 0.55), 2); break;
            case 2: /* alternate: odd and even trade places */
              v = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 2.2 + (i % 2) * Math.PI)); break;
            case 3: /* sparkle: steady glow with little pops */
              v = 0.8 + 0.2 * Math.sin(t * 1.1 + seeds[i]);
              if (Math.sin(t * 5.5 + seeds[i] * 7) > 0.93) v = 0.25;
              break;
            case 4: /* slow breathing, color groups take turns */
              v = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.4 + (i % 5) * 1.256)); break;
            default: /* wave rolling in from the top corners */
              v = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 3 - (i / n) * 18.85));
          }
          return v;
        }
        var NPAT = 6;
        function draw(now) {
          var t = (now - startT) / 1000, n = pts.length, i, p, v, r, c;
          if (!lightsPaused && t > nextSwitch) {
            prevPat = pat;
            do { pat = Math.floor(Math.random() * NPAT); } while (pat === prevPat);
            fade = 0;
            nextSwitch = t + 30 + Math.random() * 10; /* new pattern every 30 to 40 seconds */
          }
          if (fade < 1) fade = Math.min(1, fade + 0.012);
          lx.clearRect(0, 0, LW, LH);
          /* wire */
          lx.strokeStyle = "rgba(25,25,25,.75)"; lx.lineWidth = 1.4;
          lx.beginPath(); lx.rect(3, 3, LW - 6, LH - 6); lx.stroke();
          for (i = 0; i < n; i++) {
            c = colors[i % colors.length];
            if (lightsPaused) v = 0.9;
            else v = level(pat, i, n, t) * fade + level(prevPat, i, n, t) * (1 - fade);
            r = LW < 600 ? 4 : 5;
            lx.globalAlpha = 0.18 * v; lx.fillStyle = c;
            lx.beginPath(); lx.arc(pts[i][0], pts[i][1], r * 2.3, 0, 6.2832); lx.fill();
            lx.globalAlpha = 0.35 + 0.65 * v;
            lx.beginPath(); lx.arc(pts[i][0], pts[i][1], r, 0, 6.2832); lx.fill();
            lx.globalAlpha = 0.5 * v; lx.fillStyle = "#fff";
            lx.beginPath(); lx.arc(pts[i][0] - r * 0.3, pts[i][1] - r * 0.3, r * 0.35, 0, 6.2832); lx.fill();
          }
          lx.globalAlpha = 1;
        }
        var lastDraw = 0, lightsRaf = 0;
        function loop(now) {
          lightsRaf = 0;
          if (lightsPaused || document.hidden) return;
          if (now - lastDraw > 70) { lastDraw = now; draw(now); } /* about 14 steps a second */
          lightsRaf = requestAnimationFrame(loop);
        }
        function refreshLights() {
          if (lightsRaf) cancelAnimationFrame(lightsRaf);
          lightsRaf = 0;
          draw(performance.now());
          if (!lightsPaused && !document.hidden) lightsRaf = requestAnimationFrame(loop);
        }
        build();
        window.addEventListener("resize", function () { build(); refreshLights(); });
        document.addEventListener("visibilitychange", refreshLights);
        refreshLights();
        if (!reduce && !calm) {
          var lb = document.createElement("button");
          lb.type = "button";
          lb.className = "wd-snowbtn wd-lightsbtn";
          lb.textContent = "\u2726";
          lb.setAttribute("aria-label", "Animate Christmas lights");
          lb.title = "Toggle Christmas light animation";
          lb.setAttribute("aria-pressed", lightsPaused ? "false" : "true");
          lb.addEventListener("click", function () {
            lightsPaused = !lightsPaused;
            try { localStorage.setItem("wd-lights-motion", lightsPaused ? "off" : "on"); } catch (e) {}
            lb.setAttribute("aria-pressed", lightsPaused ? "false" : "true");
            refreshLights();
          });
          document.body.appendChild(lb);
        }
      }
    }

    /* ---------- Falling snow ---------- */
    if (reduce) return; /* no motion for people who asked for less */
    var cv = document.createElement("canvas");
    cv.className = "wd-snow";
    cv.setAttribute("aria-hidden", "true");
    var ctx = cv.getContext("2d");
    if (!ctx) return;
    var W = 0, H = 0, flakes = [], running = false, raf = 0;

    function size() {
      W = cv.width = window.innerWidth;
      H = cv.height = window.innerHeight;
      var n = Math.round(Math.min(150, Math.max(55, W / 9)));
      while (flakes.length < n) flakes.push(make(true));
      flakes.length = n;
    }
    function make(anywhere) {
      return {
        x: Math.random() * W,
        y: anywhere ? Math.random() * H : -10,
        r: 1.2 + Math.random() * 2.6,
        v: 0.5 + Math.random() * 1.1,
        s: Math.random() * Math.PI * 2,
        a: 0.4 + Math.random() * 0.6
      };
    }
    function tick() {
      ctx.clearRect(0, 0, W, H);
      for (var k = 0; k < flakes.length; k++) {
        var f = flakes[k];
        f.s += 0.015;
        f.y += f.v * (0.6 + f.r / 4);
        f.x += Math.sin(f.s) * 0.45;
        if (f.y > H + 6) { flakes[k] = make(false); flakes[k].x = Math.random() * W; continue; }
        if (f.x < -6) f.x = W + 6; else if (f.x > W + 6) f.x = -6;
        /* soft blue rim so flakes stay visible on light backgrounds */
        ctx.globalAlpha = f.a * 0.55;
        ctx.fillStyle = "#8fb0d6";
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r + 0.9, 0, 6.2832); ctx.fill();
        ctx.globalAlpha = f.a;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.2832); ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    }
    function start() { if (!running) { running = true; document.body.appendChild(cv); size(); raf = requestAnimationFrame(tick); } }
    function stop() { running = false; cancelAnimationFrame(raf); if (cv.parentNode) cv.parentNode.removeChild(cv); }

    var btn = document.createElement("button");
    btn.className = "wd-snowbtn";
    btn.type = "button";
    btn.textContent = "\u2744";
    btn.setAttribute("aria-label", "Turn falling snow on or off");
    btn.setAttribute("aria-pressed", snowOff ? "false" : "true");
    btn.addEventListener("click", function () {
      snowOff = !snowOff;
      try { localStorage.setItem("wd-snow", snowOff ? "off" : "on"); } catch (e) {}
      btn.setAttribute("aria-pressed", snowOff ? "false" : "true");
      if (snowOff) stop(); else start();
    });
    document.body.appendChild(btn);

    window.addEventListener("resize", function () { if (running) size(); });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { cancelAnimationFrame(raf); }
      else if (running) { raf = requestAnimationFrame(tick); }
    });
    if (!snowOff) start();
  });
})();
