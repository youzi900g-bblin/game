(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var HOLD = 700;
  var play = document.getElementById('play');
  var stage = document.getElementById('stage');
  var ledger = document.getElementById('ledger');
  var controls = document.getElementById('controls');
  var bg = document.getElementById('bg');
  var cap = document.getElementById('cap');
  var endEl = document.getElementById('end');
  var resultSection = document.getElementById('result');
  var note = document.getElementById('share-note');
  var altText = document.getElementById('alt-text');
  var canvas = document.getElementById('card');
  var formats = { tall: [1080, 1920], four: [1080, 1350], square: [1080, 1080] };
  var fmt = 'four';
  var SLOGAN = ['我可以忍受黑暗，', '如果我不曾見過太陽。'];

  var scenes = Array.prototype.map.call(stage.querySelectorAll('.scene'), function (el) {
    return {
      key: el.dataset.scene,
      label: el.dataset.label,
      time: el.dataset.time,
      cta: el.dataset.cta,
      bg: el.dataset.bg || '',
      cap: el.dataset.cap || '',
      verdict: el.querySelector('.verdict').textContent.trim(),
      el: el
    };
  });
  var idx = 0, denied = false, finished = false;

  function token(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }
  function baseUrl() {
    return location.href.split('#')[0].split('?')[0];
  }
  function today() {
    return new Intl.DateTimeFormat('zh-TW', { dateStyle: 'long' }).format(new Date());
  }

  /* ledger: the day, one row per scene */
  var ledgerRows = scenes.map(function (s) {
    var li = document.createElement('li');
    var t = document.createElement('span');
    t.className = 'ledger__t';
    t.textContent = s.time;
    var l = document.createElement('span');
    l.className = 'ledger__l';
    l.textContent = s.label;
    li.appendChild(t);
    li.appendChild(l);
    ledger.appendChild(li);
    return li;
  });

  /* controls: one hold button, one next button */
  var hold = document.createElement('button');
  hold.type = 'button';
  hold.className = 'hold';
  var holdFill = document.createElement('span');
  holdFill.className = 'hold__fill';
  var label = document.createElement('span');
  label.className = 'hold__label';
  hold.appendChild(holdFill);
  hold.appendChild(label);
  var hint = document.createElement('p');
  hint.className = 'hold__hint';
  hint.textContent = '按住不放';
  var next = document.createElement('button');
  next.type = 'button';
  next.className = 'btn next';
  next.hidden = true;
  controls.appendChild(hold);
  controls.appendChild(hint);
  controls.appendChild(next);

  function show(i) {
    idx = i;
    denied = false;
    stage.classList.remove('is-denied');
    var s = scenes[i];
    scenes.forEach(function (o, n) {
      o.el.classList.toggle('is-current', n === i);
      o.el.classList.remove('is-denied');
      ledgerRows[n].classList.toggle('is-now', n === i);
      if (n >= i) ledgerRows[n].classList.remove('is-denied');
    });
    label.textContent = '按住：' + s.cta;
    hold.setAttribute('aria-label', s.cta + '。按住不放，或用鍵盤按 Enter');
    hold.hidden = false;
    hint.hidden = false;
    hint.textContent = '按住不放';
    next.hidden = true;
    if (s.bg) { bg.style.backgroundImage = 'url(' + s.bg + ')'; bg.classList.add('is-on'); }
    else bg.classList.remove('is-on');
    cap.textContent = s.cap;
    holdFill.style.transform = '';
  }

  function deny() {
    if (denied) return;
    denied = true;
    var s = scenes[idx];
    s.el.classList.add('is-denied');
    stage.classList.add('is-denied');
    ledgerRows[idx].classList.add('is-denied');
    ledgerRows[idx].classList.remove('is-now');
    hold.hidden = true;
    hint.hidden = true;
    next.textContent = idx === scenes.length - 1 ? '這一天結束了' : '下一件';
    next.hidden = false;
    if (!reduce) {
      stage.classList.remove('is-hit');
      void stage.offsetWidth;
      stage.classList.add('is-hit');
      if (navigator.vibrate) navigator.vibrate([30, 40, 70]);
    }
    setTimeout(function () {
      var r = next.getBoundingClientRect();
      if (r.bottom > window.innerHeight - 8) next.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 450);
  }

  /* press and hold; a keyboard activation (click with no pointer) completes at once */
  var t0 = 0, raf = 0, active = false;
  function frame() {
    if (!active) return;
    var p = Math.min(1, (performance.now() - t0) / HOLD);
    holdFill.style.transform = 'scaleX(' + p + ')';
    if (p >= 1) { active = false; hold.classList.remove('is-holding'); deny(); return; }
    raf = requestAnimationFrame(frame);
  }
  hold.addEventListener('pointerdown', function (e) {
    if (denied || e.button > 0) return;
    try { hold.setPointerCapture(e.pointerId); } catch (x) {}
    active = true;
    t0 = performance.now();
    hold.classList.add('is-holding');
    raf = requestAnimationFrame(frame);
  });
  function release() {
    if (!active) return;
    var short = performance.now() - t0 < 220;
    active = false;
    cancelAnimationFrame(raf);
    hold.classList.remove('is-holding');
    holdFill.style.transform = '';
    hint.textContent = short ? '要按住不放' : '再按久一點';
    hint.classList.remove('is-nudge');
    void hint.offsetWidth;
    hint.classList.add('is-nudge');
  }
  hold.addEventListener('pointerup', release);
  hold.addEventListener('pointercancel', release);
  hold.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  hold.addEventListener('click', function (e) { if (e.detail === 0) deny(); });

  next.addEventListener('click', function () {
    if (idx < scenes.length - 1) show(idx + 1); else finish();
  });

  function finish() {
    finished = true;
    scenes.forEach(function (s) { s.el.classList.remove('is-current'); });
    controls.hidden = true;
    endEl.hidden = false;
    bg.style.backgroundImage = 'url(img/library.jpg)';
    bg.classList.add('is-on');
    cap.textContent = '喀布爾大學中央圖書館，2008 年。照片早於現行禁令';
    ledgerRows.forEach(function (r) { r.classList.remove('is-now'); r.classList.add('is-denied'); });
    resultSection.hidden = false;
    var list = scenes.map(function (s) { return s.label + '：' + s.verdict; }).join('、');
    var alt = '圖片內容：我可以忍受黑暗，如果我不曾見過太陽。我今天會做的 ' + scenes.length + ' 件事，在阿富汗她們做不到。清單：' + list + '。你的一天呢？';
    canvas.setAttribute('aria-label', alt);
    altText.textContent = alt;
    draw();
    endEl.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  }

  document.getElementById('again').addEventListener('click', function () {
    finished = false;
    endEl.hidden = true;
    controls.hidden = false;
    resultSection.hidden = true;
    show(0);
    play.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  });

  function caption() {
    return '我今天會做的 ' + scenes.length + ' 件事，在阿富汗她們被禁止或大多做不到。按住不放，去做一次看看：' + baseUrl();
  }

  function wrap(ctx, text, x, y, maxWidth, lineHeight) {
    var line = '';
    for (var i = 0; i < text.length; i++) {
      var test = line + text[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, y);
        line = text[i];
        y += lineHeight;
      } else {
        line = test;
      }
    }
    ctx.fillText(line, x, y);
    return y + lineHeight;
  }

  function draw() {
    var size = formats[fmt];
    var W = size[0], H = size[1];
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    var pad = 96;
    var paper = token('--color-paper'), ink = token('--color-ink');
    var accent = token('--color-accent'), muted = token('--color-muted'), rule = token('--color-rule-strong');
    var display = token('--font-display'), body = token('--font-body');
    var n = scenes.length;
    var square = fmt === 'square', tall = fmt === 'tall';

    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, W, H);

    var topY = tall ? 200 : 110;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = muted;
    ctx.font = '500 30px ' + body;
    ctx.textAlign = 'left';
    ctx.fillText('她們的一天', pad, topY);
    ctx.textAlign = 'right';
    ctx.font = '400 28px ' + body;
    ctx.fillText(today(), W - pad, topY);
    ctx.textAlign = 'left';

    var fs0 = square ? 62 : 80, lh = square ? 84 : 112;
    var y = topY + (square ? 120 : (tall ? 190 : 150));
    ctx.fillStyle = ink;
    ctx.font = '500 ' + fs0 + 'px ' + display;
    SLOGAN.forEach(function (line, i) { ctx.fillText(line, pad, y + lh * i); });
    y += lh * 2 - 20;

    ctx.fillStyle = rule;
    ctx.fillRect(pad, y, W - pad * 2, 3);
    y += 56;

    ctx.fillStyle = muted;
    ctx.font = '400 30px ' + body;
    ctx.fillText('我今天會做的 ' + n + ' 件事，在阿富汗：', pad, y);
    y += square ? 24 : 36;

    var footerH = square ? 160 : 240;
    var rowH = Math.min(square ? 64 : (tall ? 124 : 92), Math.floor((H - footerH - y) / n));
    var fs = Math.min(tall ? 54 : 46, Math.floor(rowH * 0.58));
    scenes.forEach(function (s) {
      ctx.fillStyle = ink;
      ctx.font = '500 ' + fs + 'px ' + body;
      ctx.textAlign = 'left';
      ctx.fillText(s.label, pad, y + fs);
      ctx.fillStyle = accent;
      ctx.font = '500 ' + fs + 'px ' + display;
      ctx.textAlign = 'right';
      ctx.fillText(s.verdict, W - pad, y + fs);
      ctx.textAlign = 'left';
      y += rowH;
    });

    ctx.fillStyle = ink;
    ctx.font = '500 ' + (square ? 40 : 52) + 'px ' + display;
    ctx.fillText('你的一天呢？按住 6 次試試', pad, H - (square ? 96 : 150));
    ctx.fillStyle = muted;
    ctx.font = '400 26px ' + body;
    ctx.fillText('資料來自聯合國文件', pad, H - (square ? 56 : 100));
    var host = location.host ? location.host + location.pathname : '';
    if (host) ctx.fillText(host, pad, H - (square ? 22 : 60));
  }

  function toBlob() {
    return new Promise(function (resolve) { canvas.toBlob(resolve, 'image/png'); });
  }

  function copyText(text, msg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { note.textContent = msg; });
    }
    note.textContent = '此瀏覽器無法自動複製，請手動複製：' + text;
    return Promise.resolve();
  }

  document.querySelectorAll('.fmt').forEach(function (b) {
    b.addEventListener('click', function () {
      fmt = b.dataset.fmt;
      document.querySelectorAll('.fmt').forEach(function (o) {
        o.setAttribute('aria-checked', o === b ? 'true' : 'false');
      });
      draw();
    });
  });

  document.getElementById('download').addEventListener('click', function () {
    toBlob().then(function (blob) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'her-day-' + scenes.length + '.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      note.textContent = '圖片已下載。';
    });
  });

  document.getElementById('share').addEventListener('click', function () {
    toBlob().then(function (blob) {
      var file = new File([blob], 'her-day.png', { type: 'image/png' });
      var data = { title: '她們的一天', text: caption() };
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        data.files = [file];
        return navigator.share(data);
      }
      if (navigator.share) return navigator.share(data);
      return copyText(caption(), '文案已複製。');
    }).catch(function () {});
  });

  document.getElementById('copy').addEventListener('click', function () {
    copyText(caption(), '文案已複製。');
  });

  show(0);

  /* manifesto: the words fill from dim to full as the section scrolls through */
    var manifesto = document.getElementById('manifesto');
  var chars = [];
  Array.prototype.forEach.call(manifesto.querySelectorAll('.t'), function (t) {
    var full = t.textContent;
    t.textContent = '';
    var sr = document.createElement('span');
    sr.className = 'visually-hidden';
    sr.textContent = full;
    var vis = document.createElement('span');
    vis.setAttribute('aria-hidden', 'true');
    Array.prototype.forEach.call(full, function (ch) {
      var s = document.createElement('span');
      s.className = 'mc';
      s.textContent = ch;
      vis.appendChild(s);
      chars.push(s);
    });
    t.appendChild(sr);
    t.appendChild(vis);
  });

  function fill() {
    var r = manifesto.getBoundingClientRect();
    var vh = window.innerHeight;
    var start = vh * 0.85;
    var p = (start - r.top) / (r.height + start - vh * 0.4);
    p = Math.max(0, Math.min(1, p));
    var cut = p * (chars.length + 4);
    chars.forEach(function (c, i) {
      c.classList.toggle('on', i < cut - 4);
      c.classList.toggle('mid', i >= cut - 4 && i < cut);
    });
  }
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { fill(); ticking = false; });
  }
  if (!reduce) {
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    fill();
  } else {
    chars.forEach(function (c) { c.classList.add('on'); });
  }

  /* timeline: each row lights as it enters */
  var rows = document.querySelectorAll('.rows li');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px' });
    rows.forEach(function (r) { io.observe(r); });
  } else {
    rows.forEach(function (r) { r.classList.add('in'); });
  }

  /* manifesto: the words fill from dim to full as the section scrolls through */
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var manifesto = document.getElementById('manifesto');
  var chars = [];
  Array.prototype.forEach.call(manifesto.querySelectorAll('.t'), function (t) {
    var full = t.textContent;
    t.textContent = '';
    var sr = document.createElement('span');
    sr.className = 'visually-hidden';
    sr.textContent = full;
    var vis = document.createElement('span');
    vis.setAttribute('aria-hidden', 'true');
    Array.prototype.forEach.call(full, function (ch) {
      var s = document.createElement('span');
      s.className = 'mc';
      s.textContent = ch;
      vis.appendChild(s);
      chars.push(s);
    });
    t.appendChild(sr);
    t.appendChild(vis);
  });

  function fill() {
    var r = manifesto.getBoundingClientRect();
    var vh = window.innerHeight;
    var start = vh * 0.85;
    var p = (start - r.top) / (r.height + start - vh * 0.4);
    p = Math.max(0, Math.min(1, p));
    var cut = p * (chars.length + 4);
    chars.forEach(function (c, i) {
      c.classList.toggle('on', i < cut - 4);
      c.classList.toggle('mid', i >= cut - 4 && i < cut);
    });
  }
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { fill(); ticking = false; });
  }
  if (!reduce) {
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    fill();
  } else {
    chars.forEach(function (c) { c.classList.add('on'); });
  }

  /* timeline: each row lights as it enters */
  var rows = document.querySelectorAll('.rows li');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px' });
    rows.forEach(function (r) { io.observe(r); });
  } else {
    rows.forEach(function (r) { r.classList.add('in'); });
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { if (finished) draw(); });
  }
})();
