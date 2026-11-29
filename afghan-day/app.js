(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var HOLD = 700;
  var play = document.getElementById('play');
  var stage = document.getElementById('stage');
  var ledger = document.getElementById('ledger');
  var controls = document.getElementById('controls');
  var bgA = document.getElementById('bg');
  var bgB = bgA.cloneNode();
  bgB.removeAttribute('id');
  bgA.parentNode.insertBefore(bgB, bgA.nextSibling);
  var bgTop = bgB;
  var cap = document.getElementById('cap');
  var endEl = document.getElementById('end');
  var resultSection = document.getElementById('result');
  var note = document.getElementById('share-note');
  var endNote = document.getElementById('end-note');
  function say(msg) { note.textContent = msg; endNote.textContent = msg; }
  var altText = document.getElementById('alt-text');
  var canvas = document.getElementById('card');
  var formats = { tall: [1080, 1920], four: [1080, 1350], square: [1080, 1080] };
  var fmt = 'four';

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

  /* two layers swap so photos cross-fade and each restarts its slow zoom */
  function setBg(url) {
    var from = bgTop, to = bgTop === bgA ? bgB : bgA;
    from.classList.remove('is-on');
    if (!url) return;
    to.style.backgroundImage = 'url(' + url + ')';
    to.classList.remove('is-on');
    void to.offsetWidth;
    to.classList.add('is-on');
    bgTop = to;
  }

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
    setBg(s.bg);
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
    setBg('img/library.jpg');
    cap.textContent = '喀布爾大學中央圖書館，2008 年。照片早於現行禁令';
    ledgerRows.forEach(function (r) { r.classList.remove('is-now'); r.classList.add('is-denied'); });
    resultSection.hidden = false;
    var list = scenes.map(function (s) { return s.label + '：' + s.verdict; }).join('、');
    var alt = '圖片內容：我今天會做的 ' + scenes.length + ' 件事，在阿富汗被禁止或受限。清單：' + list + '。你的一天呢？';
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
    if (/[?&]from=share/.test(location.search)) document.getElementById('from').hidden = false;
  show(0);
    play.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  });

  function caption() {
    return '我今天會做的 ' + scenes.length + ' 件事，在阿富汗她們被禁止或大多做不到。按住不放，去做一次看看：' + baseUrl() + '?from=share';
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

    var topY = tall ? 220 : 120;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = muted;
    ctx.font = '500 30px ' + body;
    ctx.textAlign = 'left';
    ctx.fillText('她們的一天', pad, topY);
    ctx.textAlign = 'right';
    ctx.font = '400 28px ' + body;
    ctx.fillText(today(), W - pad, topY);
    ctx.textAlign = 'left';

    var numSize = square ? 220 : 300;
    var numY = topY + (square ? 200 : 300);
    ctx.fillStyle = accent;
    ctx.font = '500 ' + numSize + 'px ' + display;
    ctx.fillText(String(n), pad, numY);
    var numW = ctx.measureText(String(n)).width;
    ctx.fillStyle = ink;
    ctx.font = '500 ' + (square ? 80 : 110) + 'px ' + display;
    ctx.fillText('件', pad + numW + 16, numY);
    ctx.font = '500 ' + (square ? 52 : 64) + 'px ' + display;
    var hy = numY + (square ? 80 : 110), lh = square ? 66 : 80;
    ctx.fillText('我今天會做的事，', pad, hy);
    ctx.fillText('在阿富汗被禁止或受限。', pad, hy + lh);
    var y = hy + lh * 2;
    ctx.fillStyle = rule;
    ctx.fillRect(pad, y - 20, W - pad * 2, 3);
    y += square ? 20 : 36;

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
    ctx.fillText('資料來自聯合國等公開文件', pad, H - (square ? 56 : 100));
    var host = location.host ? location.host + location.pathname : '';
    if (host) ctx.fillText(host, pad, H - (square ? 22 : 60));
  }

  function toBlob() {
    return new Promise(function (resolve) { canvas.toBlob(resolve, 'image/png'); });
  }

  function copyText(text, msg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { say(msg); });
    }
    say('此瀏覽器無法自動複製，請手動複製：' + text);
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
      say('圖片已下載。');
    });
  });

  function doShare() {
    return toBlob().then(function (blob) {
      var file = new File([blob], 'her-day.png', { type: 'image/png' });
      var data = { title: '她們的一天', text: caption() };
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        data.files = [file];
        return navigator.share(data);
      }
      if (navigator.share) return navigator.share(data);
      return copyText(caption(), '文案已複製，貼給一位朋友。');
    }).catch(function () {});
  }
  document.getElementById('share').addEventListener('click', doShare);
  document.getElementById('share-main').addEventListener('click', doShare);

  document.getElementById('copy').addEventListener('click', function () {
    copyText(caption(), '文案已複製。');
  });

  show(0);

  /* after: a deck of cards, tap or swipe to move; numbers count up as a card opens */
  var slides = Array.prototype.slice.call(document.querySelectorAll('#deck .slide'));
  var bar = document.getElementById('deck-bar');
  var count = document.getElementById('deck-count');
  var prev = document.getElementById('deck-prev');
  var nextBtn = document.getElementById('deck-next');
  var cur = 0;
  document.getElementById('deck').style.setProperty('--n', slides.length);
  slides.forEach(function (s) {
    var u = s.dataset.bg;
    if (u) {
      var d = document.createElement('div');
      d.className = 'slide__bg';
      d.setAttribute('aria-hidden', 'true');
      d.style.backgroundImage = 'url(' + u + ')';
      s.insertBefore(d, s.firstChild);
    }
    bar.appendChild(document.createElement('i'));
  });

  function countUp(slide) {
    Array.prototype.forEach.call(slide.querySelectorAll('.cnt'), function (el) {
      var to = parseInt(el.dataset.to, 10);
      if (reduce) { el.textContent = to; return; }
      var t0 = performance.now(), dur = 1100;
      (function step(now) {
        var p = Math.min(1, (now - t0) / dur);
        el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    });
  }

  function go(n) {
    cur = (n + slides.length) % slides.length;
    slides.forEach(function (s, i) {
      s.classList.toggle('is-on', i === cur);
      s.setAttribute('aria-hidden', i === cur ? 'false' : 'true');
      if (i === cur) s.removeAttribute('inert'); else s.setAttribute('inert', '');
    });
    Array.prototype.forEach.call(bar.children, function (b, i) {
      b.classList.toggle('is-on', i === cur);
      b.classList.toggle('is-done', i < cur);
    });
    count.textContent = (cur + 1) + ' / ' + slides.length;
    prev.disabled = cur === 0;
    nextBtn.textContent = cur === slides.length - 1 ? '從頭再看' : '下一張';
    countUp(slides[cur]);
  }
  prev.addEventListener('click', function () { go(cur - 1); });
  nextBtn.addEventListener('click', function () { go(cur + 1); });
  var deckEl = document.getElementById('deck');
  deckEl.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { go(cur + 1); } else if (e.key === 'ArrowLeft' && cur > 0) { go(cur - 1); }
  });
  var sx = null;
  deckEl.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') sx = e.clientX; });
  deckEl.addEventListener('pointerup', function (e) {
    if (sx === null) return;
    var dx = e.clientX - sx;
    sx = null;
    if (Math.abs(dx) > 60) go(dx < 0 ? cur + 1 : cur - 1);
  });
  /* a footnote or a source jump needs the source list, which is always open */
  go(0);

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { if (finished) draw(); });
  }
})();
