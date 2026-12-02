/* 小铺的互动逻辑。所有给妈咪的个人文案都在 content.js。 */
(() => {
  'use strict';
  const c = window.SHOP_CONTENT;
  const root = document.createElement('div');
  root.className = 'play-layer';
  root.hidden = true;
  root.innerHTML = '<div class="play-shade"></div><section class="play-panel" role="dialog" aria-modal="true" aria-labelledby="play-title" tabindex="-1"><header class="play-bar"><span class="play-bar-brand"></span><button class="play-close" data-do="back" aria-label="回到小铺">×</button></header><div class="play-body"></div></section>';
  document.body.append(root);
  root.querySelector('.play-bar-brand').textContent = c.title;
  const panel = root.querySelector('.play-panel');
  const body = root.querySelector('.play-body');
  const key = 'yaya-little-shop.v1.';
  const memory = new Map();
  const views = ['blessing', 'rest', 'sheep', 'fish', 'night', 'folder'];
  let view = '';
  let trigger = null;
  let focusedGift = null;
  let lastDay = day();
  let returning = false;
  let speechIndex = 0;
  let initialWhisper = true;

  function day(time = Date.now()) {
    return new Date(time + 8 * 3600000).toISOString().slice(0, 10);
  }
  function displayDay(date) {
    const [y, m, d] = date.split('-');
    return y + ' 年 ' + Number(m) + ' 月 ' + Number(d) + ' 日';
  }
  function escape(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[ch]));
  }
  function write(id, value) {
    memory.set(id, value);
    try { localStorage.setItem(key + id, JSON.stringify(value)); } catch { /* 当前会话仍可领取与收藏。 */ }
  }
  function read(id) {
    try {
      const raw = localStorage.getItem(key + id);
      if (raw !== null) return JSON.parse(raw);
    } catch { /* 部分内置浏览器仅提供会话内存。 */ }
    return memory.get(id);
  }
  function saved() {
    const ids = new Set([...memory.keys()].filter(id => id.startsWith('saved.')));
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const id = localStorage.key(i);
        if (id?.startsWith(key + 'saved.')) ids.add(id.slice(key.length));
      }
    } catch { /* 内存中的收藏仍可查看。 */ }
    return [...ids].map(read).filter(item => item && ['gift','receipt'].includes(item.kind))
      .sort((a, b) => b.date.localeCompare(a.date) || b.savedAt - a.savedAt);
  }
  function luck() { return Number(read('luck.' + day())) || 0; }
  function sync() {
    document.querySelectorAll('[data-luck]').forEach(el => { el.textContent = luck(); });
    document.querySelectorAll('[data-count]').forEach(el => { el.textContent = saved().length; });
  }
  const button = (op, text, cls = '') => '<button class="play-btn ' + cls + '" data-do="' + op + '">' + escape(text) + '</button>';
  const heading = (text) => '<h2 id="play-title">' + escape(text) + '</h2>';
  function set(html, name = view) {
    panel.dataset.scene = name;
    body.innerHTML = html;
    panel.scrollTop = 0;
  }
  function snapId(record) { return 'saved.' + record.kind + '.' + record.date; }
  function saveButton(record) {
    return button('save', read(snapId(record)) ? '已收进礼物夹 ✓' : '收进我的礼物夹', 'play-secondary');
  }
  function renderReceipt(date = day()) {
    const index = Math.floor(Date.parse(date + 'T00:00:00Z') / 86400000) % c.blessings.length;
    const snapshot = read('receipt.' + date);
    if (snapshot?.kind === 'receipt') return snapshot;
    const card = {...c.blessings[index], kind: 'receipt', date, vipLine:c.vipLine, vipStamp:c.vipStamp};
    write('receipt.' + date, card);
    return card;
  }
  function composeReceipt(r) {
    return '<article class="play-receipt"><div class="receipt-shop">' + escape(c.title) + '</div>' +
      '<div class="receipt-date">' + escape(displayDay(r.date)) + '</div><div class="receipt-divider"></div>' +
      (r.vip ? '<div class="vip-lines">' + escape(r.vipLine || c.vipLine).split('｜').join('<br>') + '</div>' :
        '<div class="receipt-name">To. ' + escape(r.name) + '</div>') +
      '<p class="receipt-words">' + escape(r.text) + '</p><p class="play-sign">——' + escape(r.sign) + '</p>' +
      '<div class="receipt-bottom"><div class="receipt-code" aria-hidden="true"></div><span class="ink-stamp">' + (r.vip ? escape(r.vipStamp || c.vipStamp) : '今日已签收') + '</span></div></article>';
  }
  function cashier() {
    return '<div class="cashier-mini" role="img" aria-label="Hello Kitty 伸出爪爪按下收银机"></div>';
  }
  function blessing() {
    focusedGift = renderReceipt();
    set(heading('今日小祝福') + cashier() + composeReceipt(focusedGift) + '<div class="play-actions">' + saveButton(focusedGift) + '</div>');
  }
  function rest() {
    const existing = read('gift.' + day());
    if (existing?.kind === 'gift') return showGift(existing);
    focusedGift = null;
    set('<div class="rest-scene" role="img" aria-label="暖灯下，小羊把靠窗软座的靠垫推给妈咪"></div>' +
      heading('靠窗的位置，给你留着') + '<p class="play-letter">' + escape(c.restNote) + '</p>' +
      '<button class="play-unwrap" data-do="unwrap"><span class="present-ribbon" aria-hidden="true">🎀</span><span>拆开给我留的礼物</span></button>');
  }
  function unwrap(event) {
    const date = day();
    let gift = read('gift.' + date);
    if (gift?.kind !== 'gift') {
      const rand = new Uint32Array(1);
      const sample = globalThis.crypto?.getRandomValues ? crypto.getRandomValues(rand)[0] / 4294967296 : Math.random();
      gift = {...c.gifts[Math.floor(sample * c.gifts.length)], kind:'gift', date, expiry:c.expiry};
      write('gift.' + date, gift);
    }
    showGift(gift);
    feedback(event, '♥', true);
    body.querySelector('#play-title')?.focus({preventScroll:true});
  }
  function coupon(g) {
    const tint = /^#[0-9a-f]{3,8}$/i.test(g.color) ? g.color : '#ffe4cd';
    return '<article class="play-coupon" style="--ticket-tint:' + tint + '"><div class="coupon-cap"><span>' + escape(c.title) + '</span><span>' + escape(g.date.replaceAll('-','.')) + '</span></div>' +
      '<div class="coupon-emblem" aria-hidden="true">' + escape(g.icon) + '</div><h3>' + escape(g.title) + '</h3><p>' + escape(g.text) + '</p><p class="play-sign">——' + escape(g.sign) + '</p>' +
      (g.stamp ? '<span class="ink-stamp coupon-stamp">' + escape(g.stamp) + '</span>' : '') +
      '<div class="coupon-expiry">有效期 · ' + escape(g.expiry || c.expiry) + '</div></article>';
  }
  function showGift(g) {
    focusedGift = g;
    set(heading('给妈咪的今日礼物') + coupon(g) + '<div class="play-actions">' + saveButton(g) + button('copy-gift', '复制给我去兑现') + '</div><div class="play-copy-status" role="status"></div>', 'gift');
    body.querySelector('#play-title').tabIndex = -1;
  }
  function folder() {
    const cards = saved();
    focusedGift = null;
    set(heading('我的礼物夹') + (cards.length ? '<p class="folder-caption">收在这台设备上的小票和礼物</p><div class="folder-list">' + cards.map((g,i) => '<button class="folder-item" data-do="detail" data-index="' + i + '"><span aria-hidden="true">' + (g.kind === 'receipt' ? '🧾' : escape(g.icon)) + '</span><span><b>' +
      escape(g.title || '今日小祝福') + '</b><small>' + escape(g.date) + ' · ' + escape(g.sign) + '</small></span></button>').join('') + '</div>' : '<div class="folder-empty"><span aria-hidden="true">💌</span><p>这里给妈咪留着。把小票或礼物券收进来，下次打开还能找到。</p></div><div class="play-actions">' + button('to-blessing','领今日小祝福') + '</div>'));
  }
  function detail(index) {
    const g = saved()[index];
    if (!g) return folder();
    focusedGift = g;
    set(heading(g.kind === 'gift' ? '收藏的礼物券' : '收藏的小祝福') + (g.kind === 'gift' ? coupon(g) : composeReceipt(g)) +
      '<div class="play-actions">' + button('to-folder','回礼物夹','play-secondary') + (g.kind === 'gift' ? button('copy-gift','复制给我去兑现') : '') + '</div><div class="play-copy-status" role="status"></div>', 'detail');
  }
  function save() {
    if (!focusedGift) return;
    const id = snapId(focusedGift);
    if (!read(id)) write(id, {...focusedGift, savedAt:Date.now()});
    const b = body.querySelector('[data-do="save"]');
    b.textContent = '已收进礼物夹 ✓';
    sync();
  }
  function sheep(event) {
    set(heading('窗边的小羊') + '<button class="sheep-window play-art" data-do="pet" aria-label="再摸摸小羊"><img src="assets/sheep.webp" alt="小羊把前蹄搭在薄荷窗台上"><span class="sheep-greens" aria-hidden="true">🍀</span></button><div class="sheep-count">🍀 今日幸运值 <strong data-luck></strong></div><p class="sheep-whisper" aria-live="polite"></p><div class="play-actions">' + button('pet','再摸摸小羊') + '</div>');
    pet(event);
  }
  function pet(event) {
    const n = luck() + 1;
    write('luck.' + day(), n);
    if (initialWhisper) { speechIndex = Number(read('whisper')) || 0; initialWhisper = false; }
    body.querySelector('.sheep-whisper').textContent = c.whispers[speechIndex % c.whispers.length];
    speechIndex++;
    write('whisper', speechIndex);
    const figure = body.querySelector('.sheep-window');
    figure.classList.remove('petted');
    void figure.offsetWidth;
    figure.classList.add('petted');
    feedback(event, '幸运值 +1 🍀');
    sync();
  }
  function feedback(event, value, hearts = false) {
    const rect = panel.getBoundingClientRect();
    const x = Math.max(70, Math.min(innerWidth - 70, event?.clientX || rect.left + rect.width / 2));
    const y = Math.max(55, Math.min(innerHeight - 20, event?.clientY || rect.top + rect.height / 2));
    for (let i=0; i < (hearts ? 3 : 1); i++) {
      const f = document.createElement('span');
      f.className = 'play-float' + (hearts ? ' tiny-heart' : '');
      f.setAttribute('aria-hidden','true');
      f.textContent = value;
      f.style.left = (x + (hearts ? (i-1)*18 : 0)) + 'px';
      f.style.top = (y + (hearts ? Math.abs(i-1)*10 : 0)) + 'px';
      root.append(f);
      setTimeout(() => f.remove(), 1050);
    }
  }
  function fish() {
    const bubbles = Array.from({length:5}, (_,i) => '<i class="fish-bubble" style="--i:' + i + '"></i>').join('');
    set(heading('窗边的小鳗鱼') + '<button class="play-art fish-window swimming" data-do="swim" aria-label="敲敲鱼缸，让小鳗鱼再游一圈"><img src="assets/fish-water.webp" alt="小鳗鱼住的窗边鱼缸"><img class="fish-sprite" src="assets/fish-sprite.webp" alt="蓝色小鱼从水草间游过"><img class="fish-leaves" src="assets/fish-leaves.webp" alt="">' + bubbles + '</button>' +
      '<p class="fish-words">' + escape(c.photoLine) + '</p><p class="fish-hint">把这句话发给我，小鳗鱼就来微信交照片。</p><div class="play-actions">' + button('copy-fish','喊小鳗鱼交张近照') + '</div><div class="play-copy-status" role="status"></div>');
  }
  function swim() {
    const bowl = body.querySelector('.fish-window');
    bowl.classList.remove('swimming');
    void bowl.offsetWidth;
    bowl.classList.add('swimming');
  }
  async function copy(text, event) {
    const status = body.querySelector('.play-copy-status');
    if (!status) return;
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch { /* 某些微信环境会拒绝 Clipboard API。 */ }
    if (!ok && status.isConnected) {
      const temp = document.createElement('textarea');
      temp.value = text;
      temp.readOnly = true;
      temp.className = 'copy-probe';
      status.append(temp);
      try { temp.select(); temp.setSelectionRange(0, text.length); ok = document.execCommand('copy') === true; } catch {}
      temp.remove();
      event.target.closest('button')?.focus({preventScroll:true});
    }
    if (!status.isConnected) return;
    status.textContent = ok ? '复制好啦，去微信戳我吧' : '';
    if (!ok) {
      const label = document.createElement('label');
      label.textContent = '长按下面这段话，选中后复制给我';
      const field = document.createElement('textarea');
      field.className = 'copy-manual';
      field.readOnly = true;
      field.value = text;
      field.rows = Math.max(3, Math.ceil(text.length / 16));
      const selectText = () => {
        if (!field.isConnected) return;
        field.focus({preventScroll:true});
        field.select();
        field.setSelectionRange(0,field.value.length);
      };
      let holdTimer;
      field.addEventListener('click',selectText);
      field.addEventListener('touchstart', () => { holdTimer = setTimeout(selectText,400); }, {passive:true});
      field.addEventListener('touchend', () => { clearTimeout(holdTimer); setTimeout(selectText,0); }, {passive:true});
      field.addEventListener('touchcancel', () => clearTimeout(holdTimer), {passive:true});
      label.append(field);
      status.append(label);
      status.scrollIntoView({block:'nearest'});
    }
  }
  function night() {
    set(heading('窗外的小夜空') + '<p class="night-hint">点哪里，烟花就开在哪里。再点点金星吧。</p><div class="night-frame"><div class="night-sky">' +
      '<button class="sky-pad" data-do="fire" aria-label="在夜空放烟花"></button><button data-do="venus" class="venus" aria-label="点亮金星"><i class="venus-core" aria-hidden="true">✦</i><span>金星</span><i class="orbits" aria-hidden="true"><b></b><b></b><b></b></i></button></div></div><p class="night-message" aria-live="polite"></p><div class="play-actions">' + button('back','回到小铺','play-secondary') + '</div>');
  }
  function burst(event, venus) {
    const sky = body.querySelector('.night-sky');
    const rect = sky.getBoundingClientRect();
    const x = venus ? rect.width * .583 : event.detail === 0 ? rect.width * .48 : event.clientX - rect.left;
    const y = venus ? rect.height * .37 : event.detail === 0 ? rect.height * .45 : event.clientY - rect.top;
    const rose = document.createElement('span');
    rose.className = 'fire-flower';
    rose.setAttribute('aria-hidden','true');
    rose.style.left = x + 'px'; rose.style.top = y + 'px';
    const colors = ['#ffce9c','#ffb2c4','#a7e6d9','#e0c4ff'];
    const tint = colors[Math.floor(Math.random()*colors.length)];
    for (let i=0;i<14;i++) {
      const ray = document.createElement('i');
      ray.style.setProperty('--angle',(i * 360 / 14) + 'deg');
      ray.style.setProperty('--radius',(i%2 ? 31 : 44) + 'px');
      ray.style.color = tint;
      rose.append(ray);
    }
    sky.append(rose);
    setTimeout(() => rose.remove(), 1150);
    if (venus) {
      const orbit = body.querySelector('.orbits');
      orbit.classList.remove('orbiting'); void orbit.offsetWidth; orbit.classList.add('orbiting');
      const msg = body.querySelector('.night-message');
      msg.textContent = '';
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) msg.textContent = c.venusLine;
      else setTimeout(() => { if (msg.isConnected) msg.textContent = c.venusLine; }, 700);
    }
  }
  function openView(name, event, push = true) {
    if (!views.includes(name)) return;
    if (!view) {
      trigger = document.activeElement;
      if (event?.target instanceof Element) trigger = event.target.closest('button,a,[data-open]') || trigger;
      if (push) { try { history.pushState({...history.state, yayaScene:name}, ''); } catch {} }
      document.documentElement.classList.add('play-lock');
      root.hidden = false;
    } else if (push) {
      try { history.replaceState({...history.state, yayaScene:name}, ''); } catch {}
    }
    view = name; focusedGift = null;
    ({blessing,rest,sheep,fish,night,folder})[name](event);
    panel.focus({preventScroll:true});
  }
  function close() {
    if (!view) return;
    view = ''; focusedGift = null; root.hidden = true;
    body.replaceChildren();
    document.documentElement.classList.remove('play-lock');
    trigger?.focus?.({preventScroll:true});
  }
  function back() {
    if (returning) return;
    if (history.state?.yayaScene) { returning = true; history.back(); }
    else close();
  }
  window.addEventListener('popstate', event => {
    returning = false;
    if (views.includes(event.state?.yayaScene)) openView(event.state.yayaScene, null, false);
    else close();
  });
  document.addEventListener('click', event => {
    const el = event.target.closest?.('[data-open],[data-do],.play-shade');
    if (!el) return;
    if (el.dataset.open) { openView(el.dataset.open, event); return; }
    if (!root.contains(el)) return;
    if (el.matches('.play-shade')) return back();
    const actions = { back, unwrap, pet, save, swim, detail: () => detail(Number(el.dataset.index)), 'to-folder': () => openView('folder',event), 'to-blessing': () => openView('blessing',event),
      'copy-gift': () => copy(focusedGift.redeem,event), 'copy-fish': () => copy(c.photoCopy,event), fire: () => burst(event,false), venus: () => burst(event,true) };
    actions[el.dataset.do]?.(event);
  });
  document.addEventListener('keydown', event => {
    if (!view) return;
    if (event.key === 'Escape') { event.preventDefault(); back(); }
    if (event.key !== 'Tab') return;
    const items = [...panel.querySelectorAll('button:not([disabled]),textarea')];
    if (!items.length) return;
    if (event.shiftKey && [items[0],panel].includes(document.activeElement)) { event.preventDefault(); items[items.length-1].focus(); }
    else if (!event.shiftKey && document.activeElement === items[items.length-1]) { event.preventDefault(); items[0].focus(); }
  });
  function checkDay() {
    const current = day();
    sync();
    if (current === lastDay) return;
    lastDay = current;
    if (view === 'blessing') blessing();
    if (view === 'rest') rest();
  }
  window.addEventListener('storage', () => { sync(); if (view === 'folder') folder(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkDay(); });
  window.addEventListener('pageshow', checkDay);
  setInterval(checkDay, 30000);
  sync();
  if (views.includes(history.state?.yayaScene)) {
    // 刷新窗口保留打开的场景。看小羊不会因刷新多领幸运值。
    if (history.state.yayaScene === 'sheep') history.replaceState({...history.state,yayaScene:undefined}, '');
    else openView(history.state.yayaScene, null, false);
  }
})();
