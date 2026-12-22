/* Новогоднее оформление главной страницы (сезон: 1 декабря — 10 января).
   Гирлянда: провод с реалистичным провисанием между точками крепления, лампы на коротких
   ножках и цоколях, мягкое свечение-ореол с неспешным мерцанием. Строится в JS по фактической
   ширине контейнера (viewBox 1:1, лампы не растягиваются), перестраивается при ресайзе.
   Снег: мягкие хлопья на canvas, три глубины (размер/скорость/прозрачность), покачивание;
   цвет холодно-серый, чтобы читаться на светлом фоне сайта. Пауза вне вьюпорта и в скрытой
   вкладке. При prefers-reduced-motion снег не запускается, гирлянда статична. Вне сезона
   ничего не добавляется. CSP: только CSSOM (element.style), без inline-атрибутов в разметке. */
(function () {
  'use strict';

  function inSeason(d) {
    var m = d.getMonth() + 1, day = d.getDate();
    return m === 12 || (m === 1 && day <= 10);
  }

  var INK = '#2a2d33';
  var LAMPS = [
    { core: '#e3000f', mid: 'rgba(227,0,15,.5)',   edge: 'rgba(227,0,15,0)' },
    { core: '#f2b632', mid: 'rgba(242,182,50,.55)', edge: 'rgba(242,182,50,0)' },
    { core: '#fff3d6', mid: 'rgba(214,178,94,.5)',  edge: 'rgba(214,178,94,0)' }
  ];
  var NS = 'http://www.w3.org/2000/svg';

  /* Обратный отсчёт до Нового года на плашке в геро-блоке.
     Статичные подписи («С наступающим!», «С Новым годом!») приходят из словарей
     страницы (data-happy), динамическая часть собрана здесь по языку <html lang>.
     В январе (1–10) вместо отсчёта — поздравление. */
  function fillCountdown() {
    var el = document.getElementById('ny-count');
    if (!el) return;
    var now = new Date();
    var raw = (document.documentElement.getAttribute('lang') || 'ru').toLowerCase();
    var lang = raw.indexOf('be') === 0 ? 'be' : (raw.indexOf('en') === 0 ? 'en' : 'ru');
    if (now.getMonth() === 0) {
      var badge = document.querySelector('.ny-badge');
      var happy = badge && badge.getAttribute('data-happy');
      var title = document.querySelector('.ny-badge-t');
      if (happy && title) title.textContent = happy;
      el.textContent = '';
      return;
    }
    var year = now.getFullYear() + 1;
    var n = Math.max(1, Math.round((new Date(year, 0, 1) - now) / 86400000));
    var forms = { ru: ['день', 'дня', 'дней'], be: ['дзень', 'дні', 'дзён'], en: ['day', 'days', 'days'] };
    function plural(x) {
      if (lang === 'en') return x === 1 ? 'day' : 'days';
      var m10 = x % 10, m100 = x % 100;
      if (m10 === 1 && m100 !== 11) return forms[lang][0];
      if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return forms[lang][1];
      return forms[lang][2];
    }
    el.textContent = lang === 'en'
      ? n + ' ' + plural(n) + ' to ' + year
      : 'до ' + year + ' года — ' + n + ' ' + plural(n);
  }

  function svgEl(name, attrs) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }

  function buildGarland(host) {
    var w = host.clientWidth;
    if (!w) return;
    var H = 46, top = 7;
    var n = Math.max(2, Math.round(w / 150));
    var span = w / n;
    var sag = Math.min(15, span * 0.1);
    host.textContent = '';
    var svg = svgEl('svg', { width: w, height: H, viewBox: '0 0 ' + w + ' ' + H, focusable: 'false', 'aria-hidden': 'true' });
    var defs = svgEl('defs', {});
    LAMPS.forEach(function (c, i) {
      var g = svgEl('radialGradient', { id: 'ny-glow-' + i });
      g.appendChild(svgEl('stop', { offset: '0', 'stop-color': c.mid }));
      g.appendChild(svgEl('stop', { offset: '1', 'stop-color': c.edge }));
      defs.appendChild(g);
    });
    svg.appendChild(defs);

    var d = 'M0 ' + top;
    var bulbs = [];
    for (var i = 0; i < n; i++) {
      var x0 = i * span, x1 = (i + 1) * span, cx = (x0 + x1) / 2, cy = top + sag * 2;
      d += ' Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + x1.toFixed(1) + ' ' + top;
      [0.25, 0.5, 0.75].forEach(function (t) {
        var mt = 1 - t;
        bulbs.push([
          mt * mt * x0 + 2 * mt * t * cx + t * t * x1,
          mt * mt * top + 2 * mt * t * cy + t * t * top
        ]);
      });
    }
    svg.appendChild(svgEl('path', { d: d, fill: 'none', stroke: INK, 'stroke-width': 1.4, 'stroke-linecap': 'round' }));
    for (var a = 0; a <= n; a++) {
      svg.appendChild(svgEl('circle', { cx: (a * span).toFixed(1), cy: top, r: 2, fill: INK }));
    }
    bulbs.forEach(function (p, idx) {
      var c = idx % LAMPS.length;
      var g = svgEl('g', { transform: 'translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')' });
      var halo = svgEl('circle', { 'class': 'ny-halo', cx: 0, cy: 10, r: 8, fill: 'url(#ny-glow-' + c + ')' });
      halo.style.animationDelay = ((idx * 0.37) % 2.8).toFixed(2) + 's';
      halo.style.animationDuration = (2.4 + (idx % 3) * 0.5).toFixed(1) + 's';
      g.appendChild(halo);
      g.appendChild(svgEl('line', { x1: 0, y1: 0, x2: 0, y2: 3.2, stroke: INK, 'stroke-width': 1.2 }));
      g.appendChild(svgEl('rect', { x: -1.7, y: 3.2, width: 3.4, height: 2.6, rx: 0.6, fill: INK }));
      g.appendChild(svgEl('path', {
        'class': 'ny-core',
        d: 'M0 5.8 C2.5 6.4 3.3 7.9 3.3 9.7 C3.3 12 1.8 13.8 0 13.8 C-1.8 13.8 -3.3 12 -3.3 9.7 C-3.3 7.9 -2.5 6.4 0 5.8 Z',
        fill: LAMPS[c].core
      }));
      g.appendChild(svgEl('ellipse', { cx: -1.1, cy: 9.2, rx: 0.8, ry: 1.3, fill: 'rgba(255,255,255,.5)' }));
      svg.appendChild(g);
    });
    host.appendChild(svg);
  }

  function startSnow(host, hero) {
    var canvas = document.createElement('canvas');
    host.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var W = 0, H = 0, flakes = [], visible = true, last = 0;

    var sprite = document.createElement('canvas');
    sprite.width = sprite.height = 64;
    var sc = sprite.getContext('2d');
    var grad = sc.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(122,138,160,.9)');
    grad.addColorStop(0.5, 'rgba(122,138,160,.45)');
    grad.addColorStop(1, 'rgba(122,138,160,0)');
    sc.fillStyle = grad;
    sc.fillRect(0, 0, 64, 64);

    function makeFlake(init) {
      var depth = Math.random(); /* 0 — дальний план, 1 — ближний */
      return {
        x: Math.random() * W,
        y: init ? Math.random() * H : -6,
        r: 0.9 + depth * 2.1,
        v: 12 + depth * 22,
        amp: 4 + Math.random() * 12,
        freq: 0.1 + Math.random() * 0.25,
        ph: Math.random() * Math.PI * 2,
        a: 0.18 + depth * 0.34
      };
    }
    function resize() {
      W = host.clientWidth; H = host.clientHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.max(18, Math.min(48, Math.round(W * H / 26000)));
      while (flakes.length < n) flakes.push(makeFlake(true));
      flakes.length = n;
    }
    function tick(ts) {
      requestAnimationFrame(tick);
      if (!visible || document.hidden) { last = ts; return; }
      var dt = Math.min(0.05, (ts - last) / 1000 || 0);
      last = ts;
      ctx.clearRect(0, 0, W, H);
      var t = ts / 1000;
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.v * dt;
        if (f.y > H + 6) { flakes[i] = makeFlake(false); continue; }
        var x = f.x + Math.sin(t * f.freq * 2 * Math.PI + f.ph) * f.amp;
        var s = f.r * 4;
        ctx.globalAlpha = f.a;
        ctx.drawImage(sprite, x - s / 2, f.y - s / 2, s, s);
      }
      ctx.globalAlpha = 1;
    }
    resize();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }, { threshold: 0 }).observe(hero);
    }
    requestAnimationFrame(function (ts) { last = ts; requestAnimationFrame(tick); });
    return resize;
  }

  function init() {
    if (!inSeason(new Date())) return;
    var hero = document.querySelector('.hero'); if (!hero) return;
    hero.classList.add('ny-on');
    var garland = document.getElementById('ny-garland');
    var snowHost = document.getElementById('ny-snow');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var resizeSnow = null;
    if (garland) buildGarland(garland);
    fillCountdown();
    if (!reduce && snowHost) resizeSnow = startSnow(snowHost, hero);
    var tm = null, lastW = garland ? garland.clientWidth : 0;
    window.addEventListener('resize', function () {
      if (tm) clearTimeout(tm);
      tm = setTimeout(function () {
        if (garland && Math.abs(garland.clientWidth - lastW) > 4) {
          lastW = garland.clientWidth;
          buildGarland(garland);
        }
        if (resizeSnow) resizeSnow();
      }, 150);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
