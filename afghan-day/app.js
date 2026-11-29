(function () {
  var stage = document.getElementById('stage');
  var wantsEl = document.getElementById('wants');
  var summary = document.getElementById('summary');
  var resultSection = document.getElementById('result');
  var countEl = document.getElementById('count');
  var note = document.getElementById('share-note');
  var altText = document.getElementById('alt-text');
  var canvas = document.getElementById('card');
  var tally = document.getElementById('tally');
  var bar = document.getElementById('sharebar');
  var barText = document.getElementById('sharebar-text');
  var resultInView = false;
  var formats = { tall: [1080, 1920], four: [1080, 1350], square: [1080, 1080] };
  var fmt = 'four';

  var scenes = Array.prototype.map.call(stage.querySelectorAll('.scene'), function (el) {
    return {
      key: el.dataset.scene,
      label: el.dataset.label,
      verdict: el.querySelector('.verdict').textContent.trim(),
      el: el
    };
  });
  var chips = [];

  function token(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function baseUrl() {
    return location.href.split('#')[0].split('?')[0];
  }

  /* chips are built from the scene articles, which stay the single source of truth */
  scenes.forEach(function (s) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'want';
    b.setAttribute('aria-pressed', 'false');
    b.dataset.scene = s.key;
    var lab = document.createElement('span');
    lab.className = 'want__label';
    lab.textContent = s.label;
    var box = document.createElement('span');
    box.className = 'want__box';
    box.setAttribute('aria-hidden', 'true');
    b.appendChild(lab);
    b.appendChild(box);
    b.addEventListener('click', function () {
      b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
      render();
    });
    wantsEl.appendChild(b);
    chips.push(b);
  });

  function selected() {
    return scenes.filter(function (s) {
      return stage.querySelector('.scene.is-open[data-scene="' + s.key + '"]');
    });
  }

  function render() {
    var on = chips.filter(function (c) { return c.getAttribute('aria-pressed') === 'true'; })
      .map(function (c) { return c.dataset.scene; });
    scenes.forEach(function (s) { s.el.classList.toggle('is-open', on.indexOf(s.key) !== -1); });
    var n = on.length;
    var first = n > 0 && !stage.classList.contains('has-result');
    stage.classList.toggle('has-result', n > 0);
    if (first) {
      var r = summary.getBoundingClientRect();
      if (r.bottom > window.innerHeight - 80) summary.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    summary.textContent = n ? '你勾了 ' + n + ' 件。在阿富汗，這 ' + n + ' 件事都被禁止或受限。' : '';
    countEl.textContent = n;
    resultSection.hidden = n === 0;
    tally.textContent = '已勾 ' + n + ' ／ ' + scenes.length;
    barText.textContent = '已勾 ' + n + ' 件';
    syncBar(n);
    if (n) { draw(); updateText(); }
  }

  function syncBar(n) {
    bar.classList.toggle('is-on', n > 0 && !resultInView);
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      resultInView = entries[0].isIntersecting;
      syncBar(selected().length);
    }).observe(resultSection);
  }

  function caption() {
    var n = selected().length;
    return '我今天會做的 ' + n + ' 件事，在阿富汗她們做不到。 ' + baseUrl() + '?c=' + n;
  }

  function updateText() {
    var list = selected().map(function (s) { return s.label + '：' + s.verdict; }).join('、');
    var alt = '圖片內容：我今天會做的 ' + selected().length + ' 件事，在阿富汗她們做不到。清單：' + list + '。你的一天呢？';
    canvas.setAttribute('aria-label', alt);
    altText.textContent = alt;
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
    var accent = token('--color-accent'), muted = token('--color-muted'), gold = token('--color-rule-strong');
    var display = token('--font-display'), body = token('--font-body');
    var items = selected();
    var n = items.length;

    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, W, H);

    var square = fmt === 'square';
    var topY = fmt === 'tall' ? 220 : 120;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = muted;
    ctx.font = '500 30px ' + body;
    ctx.fillText('她們的一天', pad, topY);

    var numSize = square ? 220 : 300;
    var numY = topY + (square ? 200 : 300);
    ctx.fillStyle = accent;
    ctx.font = '500 ' + numSize + 'px ' + display;
    ctx.fillText(String(n), pad, numY);
    var numW = ctx.measureText(String(n)).width;
    ctx.fillStyle = ink;
    ctx.font = '500 ' + (square ? 80 : 110) + 'px ' + display;
    ctx.fillText('件', pad + numW + 16, numY);

    ctx.fillStyle = ink;
    ctx.font = '500 ' + (square ? 52 : 64) + 'px ' + display;
    var hy = numY + (square ? 80 : 110), lh = square ? 66 : 80;
    ctx.fillText('我今天會做的事，', pad, hy);
    ctx.fillText('在阿富汗，她們做不到。', pad, hy + lh);
    var y = hy + lh * 2;

    ctx.fillStyle = gold;
    ctx.fillRect(pad, y - 20, W - pad * 2, 3);
    y += 36;

    var footerH = square ? 150 : 230;
    var rowH = Math.min(square ? 62 : (fmt === 'tall' ? 120 : 84), Math.floor((H - footerH - y) / Math.max(n, 1)));
    var fs = Math.min(fmt === 'tall' ? 54 : 46, Math.floor(rowH * 0.58));
    items.forEach(function (s) {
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
    ctx.fillText('你的一天呢？', pad, H - (square ? 96 : 150));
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
      a.download = 'her-day-' + selected().length + '.png';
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

  /* a friend's count, carried in the link */
  var m = /[?&]c=(\d+)/.exec(location.search);
  var friend = m ? parseInt(m[1], 10) : 0;
  if (friend >= 1 && friend <= scenes.length) {
    var ch = document.getElementById('challenge');
    ch.textContent = '你的朋友今天會做的 ' + friend + ' 件事，在阿富汗她們做不到。你的一天呢？';
    ch.hidden = false;
  }

  /* one scene a day, rotating; no streaks, no score */
  var daily = document.getElementById('daily');
  var slot = document.getElementById('daily-slot');
  var local = new Date();
  var dayNo = Math.floor((Date.now() - local.getTimezoneOffset() * 60000) / 86400000);
  var today = scenes[dayNo % scenes.length];
  var clone = today.el.cloneNode(true);
  clone.removeAttribute('id');
  clone.classList.add('is-open', 'scene--daily');
  slot.appendChild(clone);
  document.getElementById('daily-lead').textContent = '今天是第 ' + (dayNo % scenes.length + 1) + ' 件，共 ' + scenes.length + ' 件。明天換下一件。';
  daily.hidden = false;
  document.getElementById('daily-share').addEventListener('click', function () {
    var text = '今天這一件：' + today.el.querySelector('.scene__q').textContent + today.verdict + ' ' + baseUrl();
    if (navigator.share) {
      navigator.share({ title: '她們的一天', text: text }).catch(function () {});
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text);
      document.getElementById('daily-share').textContent = '已複製';
    }
  });

  render();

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
    document.fonts.ready.then(function () { if (selected().length) draw(); });
  }
})();
