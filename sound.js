/* 小铺自写的八音盒圆舞曲。第一次点声音开关，才建立 Web Audio 音频通道。 */
(() => {
  'use strict';
  const button = document.getElementById('sound-toggle');
  if (!button) return;
  const label = button.querySelector('[data-sound-label]');
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  let context;
  let master;
  let enabled = false;
  let pageActive = true;
  let timer = 0;
  let pending = 0;
  let beat = 0;
  let nextBeat = 0;
  let lastChime = -1;
  let lastChimeKey = '';
  const voices = new Set();

  // 每格半拍，一小节六格。空拍留给拨片的余音。
  // 每行左边是三个和弦音，右边是旋律；前八小节问，后八小节答。
  const bars = [
    [[55, 62, 67], [71, 0, 74, 76, 74, 0]],
    [[52, 59, 64], [71, 0, 67, 0, 69, 0]],
    [[48, 55, 64], [72, 0, 76, 79, 76, 0]],
    [[50, 57, 66], [74, 0, 0, 69, 0, 0]],
    [[55, 62, 67], [71, 0, 74, 76, 74, 0]],
    [[52, 59, 67], [79, 0, 76, 0, 71, 0]],
    [[50, 57, 66], [69, 0, 71, 72, 74, 0]],
    [[55, 62, 67], [71, 0, 0, 0, 0, 0]],
    [[48, 55, 64], [72, 0, 76, 79, 76, 0]],
    [[55, 62, 71], [74, 0, 71, 0, 67, 0]],
    [[52, 59, 67], [71, 0, 74, 76, 79, 0]],
    [[50, 57, 66], [78, 0, 74, 0, 0, 0]],
    [[48, 55, 64], [76, 0, 79, 76, 72, 0]],
    [[55, 62, 71], [74, 0, 71, 0, 67, 0]],
    [[50, 57, 66], [69, 0, 72, 69, 66, 0]],
    [[55, 62, 67], [67, 0, 0, 0, 0, 0]]
  ];
  const frequency = midi => 440 * Math.pow(2, (midi - 69) / 12);
  const audible = () => enabled && pageActive && !document.hidden;

  function updateButton(text, description) {
    label.textContent = text;
    button.setAttribute('aria-pressed', String(enabled));
    button.setAttribute('aria-label', description);
    button.title = description;
  }
  function tone(hz, time, length, level, wave = 'sine', endHz = hz) {
    const source = context.createOscillator();
    const envelope = context.createGain();
    source.type = wave;
    source.frequency.setValueAtTime(hz, time);
    if (endHz !== hz) source.frequency.exponentialRampToValueAtTime(endHz, time + length * .6);
    envelope.gain.setValueAtTime(.00001, time);
    envelope.gain.exponentialRampToValueAtTime(level, time + .012);
    envelope.gain.exponentialRampToValueAtTime(.00001, time + length);
    source.connect(envelope);
    envelope.connect(master);
    voices.add(source);
    source.onended = () => {
      voices.delete(source);
      source.disconnect();
      envelope.disconnect();
    };
    source.start(time);
    source.stop(time + length + .015);
  }
  function bell(midi, time, length, level) {
    const hz = frequency(midi);
    tone(hz, time, length, level);
    tone(hz * 2.005, time, length * .35, level * .2);
  }
  function schedule() {
    if (!audible() || context.state !== 'running') return;
    const now = context.currentTime;
    // 页面忙碌时跳过过期的音符，避免恢复时一口气补响。
    if (nextBeat < now - .05) nextBeat = now + .025;
    while (nextBeat <= now + .16) {
      const [chord, melody] = bars[Math.floor(beat / 6)];
      const slot = beat % 6;
      if (melody[slot]) bell(melody[slot], nextBeat, .85, .175);
      if (slot === 0) tone(frequency(chord[0]), nextBeat, .68, .115, 'triangle');
      if (slot === 2 || slot === 4) {
        tone(frequency(chord[slot / 2]), nextBeat, .42, .082);
      }
      nextBeat += .31;
      beat = (beat + 1) % (bars.length * 6);
    }
  }
  function stopNotes() {
    clearInterval(timer);
    timer = 0;
    voices.forEach(source => {
      try { source.stop(); } catch { /* 已自然结束。 */ }
    });
  }
  function updatePlayback() {
    if (!audible() || context.state !== 'running') {
      stopNotes();
      return;
    }
    clearTimeout(pending);
    updateButton('声音开', '关闭小铺音乐和音效');
    if (timer) return;
    nextBeat = context.currentTime + .025;
    schedule();
    timer = setInterval(schedule, 80);
  }
  function stopSound() {
    clearTimeout(pending);
    stopNotes();
    if (context && context.state !== 'closed') {
      Promise.resolve(context.suspend()).catch(() => {});
    }
  }
  function failed() {
    enabled = false;
    stopSound();
    updateButton('再试声音', '声音未能开启，点一下重试');
  }
  function resume() {
    if (!audible()) return;
    clearTimeout(pending);
    try {
      if (!context || context.state === 'closed') {
        context = new AudioEngine();
        master = context.createGain();
        master.gain.value = .55;
        master.connect(context.destination);
        context.onstatechange = updatePlayback;
      }
      if (context.state === 'running') return updatePlayback();
      // 与点击处在同一轮事件里调用 resume，兼容需要手势解锁的手机浏览器。
      const activation = context.resume();
      pending = setTimeout(() => {
        if (audible() && context.state !== 'running') failed();
      }, 2200);
      Promise.resolve(activation).then(updatePlayback, () => {
        if (audible() && context.state !== 'running') failed();
      });
    } catch {
      failed();
    }
  }
  if (!AudioEngine) {
    updateButton('声音不可用', '当前浏览器不能播放小铺音效');
    button.disabled = true;
    return;
  }
  updateButton('声音关', '开启小铺音乐和音效');
  button.addEventListener('click', () => {
    enabled = !enabled;
    if (enabled) {
      updateButton('开启中', '取消开启声音');
      resume();
    } else {
      stopSound();
      updateButton('声音关', '开启小铺音乐和音效');
    }
  });

  const chimes = {
    blessing(t) { bell(79, t, .25, .23); bell(86, t + .095, .55, .22); },
    pet(t) { tone(640, t, .16, .19, 'sine', 850); },
    unwrap(t) { [72, 76, 79, 84].forEach((n, i) => bell(n, t + .09 * i, .68, .19)); },
    swim(t) { tone(450, t, .13, .22, 'sine', 830); tone(590, t + .15, .14, .18, 'sine', 990); },
    fire(t) { tone(570, t, .17, .14, 'sine', 860); bell(83, t + .12, .31, .14); },
    venus(t) { [79, 83, 86, 91].forEach((n, i) => bell(n, t + i * .115, .64, .13)); }
  };
  // 使用捕获阶段：拆券、摸羊等动作会在同一次点击中替换按钮。
  document.addEventListener('click', event => {
    const action = event.target.closest?.('[data-open],[data-do]');
    if (!action || !audible()) return;
    if (context.state !== 'running') resume();
    if (context.state !== 'running') return;
    const key = action.dataset.do || action.dataset.open;
    const aliases = {sheep:'pet', fish:'swim', 'to-blessing':'blessing'};
    const sound = aliases[key] || key;
    const play = chimes[sound];
    const now = context.currentTime;
    if (!play || now - lastChime < (sound === lastChimeKey ? .18 : .055)) return;
    lastChime = now;
    lastChimeKey = sound;
    play(now + .012);
  }, true);
  function syncVisibility() {
    if (audible()) resume();
    else stopSound();
  }
  document.addEventListener('visibilitychange', syncVisibility);
  window.addEventListener('pagehide', () => { pageActive = false; stopSound(); });
  window.addEventListener('pageshow', () => { pageActive = true; syncVisibility(); });
})();
