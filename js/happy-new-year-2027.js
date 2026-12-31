/* ==========================================================================
   BINKOD TECH — happy-new-year-2027.js
   Seasonal "Happy New Year 2027" greeting for the root homepage and the
   Device Matrix homepage. Fireworks rise from the bottom and burst from the
   centre for the first seconds, then the greeting pops in and the whole
   overlay removes itself: seven seconds in total, on every page load. The
   sequence only runs between 31 December and 5 January while the season's
   new year is 2027. No dependencies.
   ========================================================================== */
(function () {
  'use strict';

  var TARGET_NEW_YEAR = 2027; /* the greeting's year */
  var LAST_DAY_OF_SEASON = 5; /* 1 January … 5 January */
  var TOTAL_MS = 7000; /* the whole sequence lasts seven seconds */
  var GREETING_AT_MS = 2500; /* fireworks first, then the text */
  var FADE_AT_MS = 6550; /* the fade-out starts before the seven seconds */

  var FIREWORK_COLORS = [
    '#ff2d75',
    '#ffd166',
    '#4cc9f0',
    '#7bed9f',
    '#c77dff',
    '#ff8500',
    '#f72585',
    '#48cae4',
    '#ffd60a',
    '#b5179e'
  ];

  /* Fireworks launch from the bottom; the flagged shots burst straight from
     the centre so the screen fills from the first moment. The last four keep
     the sky alive while the greeting stays on screen. */
  var SHOTS = [
    { t: 40 },
    { t: 260, center: true },
    { t: 450 },
    { t: 660, center: true },
    { t: 850 },
    { t: 1060, center: true },
    { t: 1260 },
    { t: 1480, center: true },
    { t: 1660 },
    { t: 1900 },
    { t: 2120, center: true },
    { t: 2360 },
    { t: 2760 },
    { t: 3040, center: true },
    { t: 3340 },
    { t: 3620, center: true },
    { t: 3900 },
    { t: 4350 },
    { t: 4850, center: true },
    { t: 5400 },
    { t: 5950, center: true }
  ];

  /* 31 December of this year, then 1–5 January of the new year. Outside that
     window — and in any other new-year season — nothing is injected. */
  function isGreetingSeason(now) {
    var month = now.getMonth() + 1;
    var day = now.getDate();
    var newYear = month === 12 ? now.getFullYear() + 1 : now.getFullYear();

    if (newYear !== TARGET_NEW_YEAR) {
      return false;
    }
    if (month === 12) {
      return day === 31;
    }
    if (month === 1) {
      return day >= 1 && day <= LAST_DAY_OF_SEASON;
    }
    return false;
  }

  function wordMarkup(text, index) {
    return (
      '<span class="hny2027__word" style="--i:' +
      index +
      '"><span class="hny2027__grad">' +
      text +
      '</span></span>'
    );
  }

  function setupHappyNewYear() {
    if (!isGreetingSeason(new Date())) {
      return;
    }
    /* One overlay per page. */
    if (document.getElementById('hny2027')) {
      return;
    }

    var overlay = document.createElement('div');
    overlay.id = 'hny2027';
    overlay.className = 'hny2027';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.innerHTML =
      '<canvas class="hny2027__canvas"></canvas>' +
      '<div class="hny2027__greeting">' +
      '<div class="hny2027__row">' +
      wordMarkup('Happy', 0) +
      wordMarkup('New', 1) +
      wordMarkup('Year', 2) +
      '</div>' +
      '<div class="hny2027__row hny2027__row--year">' +
      '<span class="hny2027__word hny2027__word--year" style="--i:3">' +
      '<span class="hny2027__grad hny2027__grad--year">' +
      TARGET_NEW_YEAR +
      '</span></span>' +
      '</div>' +
      '</div>';
    document.body.appendChild(overlay);

    var prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var greetingTimer = 0;
    var fadeTimer = 0;
    var removalTimer = 0;
    var detach = function () {};

    if (!prefersReducedMotion) {
      detach = startFireworks(overlay);
    }

    greetingTimer = window.setTimeout(
      function () {
        overlay.classList.add('is-greeting');
      },
      prefersReducedMotion ? 0 : GREETING_AT_MS
    );

    fadeTimer = window.setTimeout(function () {
      overlay.classList.add('is-leaving');
    }, FADE_AT_MS);

    removalTimer = window.setTimeout(function () {
      window.clearTimeout(greetingTimer);
      window.clearTimeout(fadeTimer);
      detach();
      if (overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
      }
    }, TOTAL_MS);
  }

  /* ------------------------------------------------------------------ */
  /* Canvas fireworks                                                    */
  /* ------------------------------------------------------------------ */
  function startFireworks(overlay) {
    var canvas = overlay.querySelector('canvas');
    var context = canvas.getContext('2d');
    if (!context) {
      return function () {};
    }

    var width = 0;
    var height = 0;
    var dpr = 1;
    var rockets = [];
    var particles = [];
    var flashes = [];
    var rafId = 0;
    var startedAt = 0;
    var lastFrameAt = 0;
    var nextShot = 0;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function pickColor() {
      return FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
    }

    function launch() {
      rockets.push({
        x: width * (0.08 + Math.random() * 0.84),
        y: height + 8,
        vx: (Math.random() - 0.5) * 1.4,
        vy: -(9 + Math.random() * 4),
        targetY: height * (0.1 + Math.random() * 0.34),
        color: pickColor()
      });
    }

    function centerBurst() {
      explode(
        width * (0.5 + (Math.random() - 0.5) * 0.34),
        height * (0.3 + Math.random() * 0.24),
        pickColor(),
        true
      );
    }

    function explode(x, y, color, big) {
      flashes.push({
        x: x,
        y: y,
        radius: 4,
        max: big ? 76 : 50,
        alpha: 0.9,
        color: color
      });

      var count = big ? 48 : 32;
      var base = big ? 2.8 : 2.2;
      var spread = big ? 3.6 : 2.8;

      for (var i = 0; i < count; i++) {
        var angle = (Math.PI * 2 * i) / count + Math.random() * 0.16;
        var speed = base + Math.random() * spread;
        particles.push({
          x: x,
          y: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: Math.random() < 0.28 ? pickColor() : color,
          life: 1,
          decay: 0.011 + Math.random() * 0.013,
          size: 1.4 + Math.random() * 1.9
        });
      }
    }

    function rgba(hex, alpha) {
      var value = parseInt(hex.slice(1), 16);
      var red = (value >> 16) & 255;
      var green = (value >> 8) & 255;
      var blue = value & 255;
      return 'rgba(' + red + ',' + green + ',' + blue + ',' + alpha + ')';
    }

    function frame(now) {
      rafId = window.requestAnimationFrame(frame);

      var delta = lastFrameAt ? Math.min(now - lastFrameAt, 50) : 16;
      lastFrameAt = now;
      var step = delta / 16.667;
      var elapsed = now - startedAt;

      while (nextShot < SHOTS.length && elapsed >= SHOTS[nextShot].t) {
        if (SHOTS[nextShot].center) {
          centerBurst();
        } else {
          launch();
        }
        nextShot++;
      }

      context.clearRect(0, 0, width, height);
      context.globalCompositeOperation = 'lighter';

      var i;
      var item;

      for (i = rockets.length - 1; i >= 0; i--) {
        item = rockets[i];
        item.x += item.vx * step;
        item.y += item.vy * step;

        context.globalAlpha = 0.5;
        context.strokeStyle = item.color;
        context.lineWidth = 4;
        context.beginPath();
        context.moveTo(item.x, item.y);
        context.lineTo(item.x - item.vx * 2, item.y - item.vy * 2.2);
        context.stroke();

        context.globalAlpha = 1;
        context.strokeStyle = item.color;
        context.lineWidth = 1.6;
        context.beginPath();
        context.moveTo(item.x, item.y);
        context.lineTo(item.x - item.vx * 1.4, item.y - item.vy * 1.5);
        context.stroke();

        context.fillStyle = '#ffffff';
        context.beginPath();
        context.arc(item.x, item.y, 2.4, 0, Math.PI * 2);
        context.fill();

        if (item.y <= item.targetY) {
          explode(item.x, item.y, item.color, false);
          rockets.splice(i, 1);
        } else if (item.y < -30) {
          rockets.splice(i, 1);
        }
      }

      for (i = flashes.length - 1; i >= 0; i--) {
        item = flashes[i];
        item.radius += (item.max - item.radius) * 0.2 * step;
        item.alpha -= 0.07 * step;
        if (item.alpha <= 0) {
          flashes.splice(i, 1);
          continue;
        }
        var glow = context.createRadialGradient(
          item.x,
          item.y,
          0,
          item.x,
          item.y,
          item.radius
        );
        glow.addColorStop(0, rgba('#ffffff', item.alpha));
        glow.addColorStop(0.35, rgba(item.color, item.alpha * 0.65));
        glow.addColorStop(1, rgba(item.color, 0));
        context.globalAlpha = 1;
        context.fillStyle = glow;
        context.beginPath();
        context.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
        context.fill();
      }

      for (i = particles.length - 1; i >= 0; i--) {
        item = particles[i];
        item.vy += 0.055 * step;
        item.vx *= Math.pow(0.985, step);
        item.vy *= Math.pow(0.985, step);
        item.x += item.vx * step;
        item.y += item.vy * step;
        item.life -= item.decay * step;
        if (item.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        context.globalAlpha = Math.max(0, Math.min(1, item.life * item.life));
        context.fillStyle = item.color;
        context.beginPath();
        context.arc(
          item.x,
          item.y,
          item.size * (0.4 + item.life * 0.6),
          0,
          Math.PI * 2
        );
        context.fill();
      }

      context.globalAlpha = 1;
      context.globalCompositeOperation = 'source-over';
    }

    resize();
    startedAt = window.performance && window.performance.now
      ? window.performance.now()
      : Date.now();
    lastFrameAt = 0;
    rafId = window.requestAnimationFrame(frame);

    window.addEventListener('resize', resize);

    return function stopFireworks() {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      rockets.length = 0;
      particles.length = 0;
      flashes.length = 0;
      context.clearRect(0, 0, width, height);
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupHappyNewYear);
  } else {
    setupHappyNewYear();
  }
})();
