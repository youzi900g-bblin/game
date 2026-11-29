(function () {
  var scenes = {
    school: '想上學',
    work: '想工作',
    out: '想自己出門',
    voice: '想在外面說話'
  };
  var tried = [];
  var wants = document.querySelectorAll('.want');
  var cards = document.querySelectorAll('.scene');
  var resultSection = document.getElementById('result');
  var countEl = document.getElementById('count');
  var note = document.getElementById('share-note');
  var canvas = document.getElementById('card');

  function token(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function open(key) {
    cards.forEach(function (c) { c.classList.toggle('is-open', c.dataset.scene === key); });
    wants.forEach(function (w) {
      var on = w.dataset.scene === key;
      w.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) w.classList.add('is-done');
    });
    if (tried.indexOf(key) === -1) tried.push(key);
    countEl.textContent = tried.length;
    resultSection.hidden = false;
    draw();
  }

  wants.forEach(function (w) {
    w.setAttribute('aria-pressed', 'false');
    w.addEventListener('click', function (e) {
      e.preventDefault();
      open(w.dataset.scene);
      var stage = document.getElementById('stage');
      if (window.matchMedia('(max-width: 60rem)').matches) {
        stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  function wrap(ctx, text, x, y, maxWidth, lineHeight) {
    var line = '';
    var chars = text.split('');
    for (var i = 0; i < chars.length; i++) {
      var test = line + chars[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, y);
        line = chars[i];
        y += lineHeight;
      } else {
        line = test;
      }
    }
    ctx.fillText(line, x, y);
    return y + lineHeight;
  }

  function draw() {
    var ctx = canvas.getContext('2d');
    var W = canvas.width, H = canvas.height, pad = 96;
    var paper = token('--color-paper'), ink = token('--color-ink');
    var accent = token('--color-accent'), muted = token('--color-muted'), gold = token('--color-gold');
    var display = token('--font-display'), body = token('--font-body');

    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, W, 16);

    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = muted;
    ctx.font = '600 34px ' + body;
    ctx.fillText('她們的一天', pad, 120);

    ctx.fillStyle = ink;
    ctx.font = '700 96px ' + display;
    var y = wrap(ctx, '我在阿富汗的一天，被擋下 ' + tried.length + ' 次。', pad, 270, W - pad * 2, 118);

    y += 40;
    ctx.fillStyle = gold;
    ctx.fillRect(pad, y - 60, W - pad * 2, 3);
    y += 30;

    tried.forEach(function (key) {
      ctx.fillStyle = ink;
      ctx.font = '500 56px ' + body;
      ctx.fillText(scenes[key] + '。', pad, y + 40);
      var w = ctx.measureText(scenes[key] + '。').width;
      ctx.fillStyle = accent;
      ctx.font = '700 56px ' + display;
      ctx.fillText('不行。', pad + w + 28, y + 40);
      y += 96;
    });

    ctx.fillStyle = ink;
    ctx.font = '500 36px ' + body;
    ctx.fillText('對她們來說，這是每一天。', pad, H - 190);
    ctx.fillStyle = muted;
    ctx.font = '400 28px ' + body;
    ctx.fillText('每一項都來自聯合國文件', pad, H - 140);
    ctx.fillText(location.host ? location.host + location.pathname : '她們的一天', pad, H - 96);
  }

  function toBlob() {
    return new Promise(function (resolve) { canvas.toBlob(resolve, 'image/png'); });
  }

  document.getElementById('download').addEventListener('click', function () {
    toBlob().then(function (blob) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'her-day.png';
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
      var data = { title: '她們的一天', text: '選一件事，看看在阿富汗，她們能不能做。', url: location.href };
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], title: data.title, text: data.text, url: data.url });
      }
      if (navigator.share) return navigator.share(data);
      return navigator.clipboard.writeText(location.href).then(function () { note.textContent = '連結已複製。'; });
    }).catch(function () {});
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { if (tried.length) draw(); });
  }
})();
