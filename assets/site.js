// Theme button, before/after slider and the demo of the app. No dependencies, no tracking.
(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (selector, from = document) => from.querySelector(selector);
  const $$ = (selector, from = document) => [...from.querySelectorAll(selector)];

  // Theme. The first paint is decided by the small script in <head>.
  const systemDark = matchMedia('(prefers-color-scheme: dark)');
  const savedTheme = () => { try { return localStorage.getItem('theme'); } catch { return null; } };
  const setTheme = (dark) => {
    root.dataset.theme = dark ? 'dark' : 'light';
    render();
  };
  const isDark = () => root.dataset.theme === 'dark';

  // Demo. Each step says how long it lasts, the stage it is on, and how many captures and images are ready.
  const strings = JSON.parse($('#demo-strings').textContent);
  const TARGETS = [
    { device: 'iPhone 6.9″', id: 'iphone_6_9', lang: 'en', tag: 'en-US', size: '1320 × 2868' },
    { device: 'iPhone 6.9″', id: 'iphone_6_9', lang: 'pt', tag: 'pt-BR', size: '1320 × 2868' },
    { device: 'Android', id: 'android_phone', lang: 'en', tag: 'en-US', size: '1080 × 1920' },
    { device: 'Android', id: 'android_phone', lang: 'pt', tag: 'pt-BR', size: '1080 × 1920' },
  ];
  const STAGE_KEYS = ['detect', 'copy', 'pub_get', 'fonts', 'generate', 'compile'];
  const CAPTURE = 6, REPORT = 7, COMPOSE = 8;
  const STEPS = [
    { ms: 1300, stage: -1, captures: 0, images: 0, cursor: 'away' },
    { ms: 1100, stage: -1, captures: 0, images: 0, cursor: 'run' },
    { ms: 220, stage: -1, captures: 0, images: 0, cursor: 'press' },
  ];
  const START = STEPS.length;
  STAGE_KEYS.forEach((_, n) => STEPS.push({ ms: n === 5 ? 1000 : 380, stage: n, captures: 0, images: 0 }));
  for (let n = 0; n < 4; n++) STEPS.push({ ms: 950, stage: CAPTURE, captures: n, images: 0 });
  STEPS.push({ ms: 900, stage: REPORT, captures: 4, images: 0 });
  for (let n = 1; n <= 4; n++) STEPS.push({ ms: 600, stage: COMPOSE, captures: 4, images: n });
  STEPS.push({ ms: 6500, stage: 9, captures: 4, images: 4 });
  const END = STEPS.length - 1;

  const demo = $('.win');
  const ui = {
    pill: $('[data-pill]'), run: $('.run'), title: $('[data-title]'), spin: $('.spin'), track: $('.track'),
    fill: $('.track div'), stages: $$('.stages li'), grid: $('[data-grid]'), detail: $('.detail'),
    cells: $$('.cell'), tabs: $$('[data-view]'), log: $('.log'), cursor: $('.cursor'), pause: $('[data-pause]'),
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const state = { step: 0, playing: true, loop: true, view: null, open: null, visible: true };
  let timer;

  const captureName = (target) => `01_plants_${target.id}_${target.tag}_${isDark() ? 'dark' : 'light'}`;
  const setText = (element, text) => { if (element.textContent !== text) element.textContent = text; };
  const setImage = (use, id) => { if (use.getAttribute('href') !== id) use.setAttribute('href', id); };

  function titleOf(step) {
    if (state.step === END) return strings.done;
    if (step.stage < 0) return strings.idle;
    if (step.stage < CAPTURE) return strings.preparing;
    if (step.stage === CAPTURE) return strings.capturing.replace('{n}', step.captures + 1);
    if (step.stage === REPORT) return strings.report;
    return strings.composing.replace('{n}', step.images);
  }

  function render() {
    const step = STEPS[state.step];
    const running = state.step >= START && state.step < END;
    const finished = state.step === END;
    const images = state.view ? state.view === 'images' : step.stage >= COMPOSE;

    ui.pill.className = 'pill ' + (running ? 'busy' : finished ? '' : 'idle');
    setText(ui.pill, running ? strings.running : finished ? strings.allDone : strings.ready);
    ui.run.classList.toggle('stop', running);
    ui.run.classList.toggle('press', state.playing && step.cursor === 'press');
    setText(ui.run, running ? strings.stop : strings.run);
    ui.spin.hidden = !running;
    ui.title.className = running ? 'shine' : '';
    setText(ui.title, titleOf(step));
    ui.track.classList.toggle('run-on', !finished);
    ui.fill.style.width = Math.max(0, Math.round((state.step - START + 1) / (END - START + 1) * 100)) + '%';
    ui.stages.forEach((item, n) => { item.className = n < step.stage ? 'done' : n === step.stage ? 'now' : ''; });

    ui.cells.forEach((cell, n) => {
      const target = TARGETS[n];
      const captured = n < step.captures;
      const now = step.stage === CAPTURE && n === step.captures;
      const image = images && n < step.images;
      const label = image ? strings.imageReady : captured ? strings.captured : now ? strings.capturingNow : strings.queued;
      cell.classList.toggle('done', captured);
      cell.classList.toggle('now', now);
      cell.disabled = !captured;
      cell.setAttribute('aria-label', `${target.device}, ${target.tag}, ${label}`);
      setImage($('use', cell), image ? `#art-${target.lang}` : captured ? `#scr-${target.lang}` : now ? '#sketch' : '#ghost');
      setText($('.cell-state', cell), label);
    });

    ui.tabs.forEach((tab) => {
      tab.setAttribute('aria-pressed', String((tab.dataset.view === 'images') === images));
      if (tab.dataset.view === 'images') tab.disabled = step.images < 4;
    });
    ui.grid.hidden = state.open !== null;
    ui.detail.hidden = state.open === null;
    if (state.open !== null) {
      const target = TARGETS[state.open];
      setImage($('use', ui.detail), `#${images ? 'art' : 'scr'}-${target.lang}`);
      setText($('.detail-name', ui.detail), captureName(target));
      setText($('[data-device]', ui.detail), target.device);
      setText($('[data-tag]', ui.detail), target.tag);
      setText($('[data-size]', ui.detail), target.size);
    }

    const lines = [['doctor', 'ready']];
    STAGE_KEYS.forEach((key, n) => { if (n <= step.stage) lines.push([key, key.replace('_', ' ')]); });
    TARGETS.forEach((target, n) => { if (n < step.captures) lines.push(['capture', 'captured ' + captureName(target)]); });
    TARGETS.forEach((target, n) => { if (n < step.images) lines.push(['compose', 'composed ' + captureName(target)]); });
    ui.log.replaceChildren(...lines.slice(-3).map(([stage, text]) => {
      const line = document.createElement('div');
      const label = document.createElement('span');
      label.textContent = `[faruvo:${stage}] `;
      line.append(label, text);
      return line;
    }));

    ui.cursor.style.display = state.playing && state.loop && step.cursor ? '' : 'none';
    ui.cursor.classList.toggle('at-run', step.cursor !== 'away');
    setText(ui.pause, state.playing ? strings.pause : strings.play);
  }

  function schedule() {
    clearTimeout(timer);
    if (!state.playing || !state.visible) return;
    timer = setTimeout(() => {
      if (state.step < END) go({ step: state.step + 1 });
      else if (state.loop) go({ step: 0, view: null, open: null });
      else go({ playing: false });
    }, STEPS[state.step].ms);
  }
  function go(change) {
    Object.assign(state, change);
    render();
    schedule();
  }

  ui.run.addEventListener('click', () => {
    const running = state.step >= START && state.step < END;
    if (running) go({ step: 0, playing: false, view: null, open: null });
    else go({ step: calm.matches ? END : START, playing: !calm.matches, loop: false, view: null, open: null });
  });
  ui.pause.addEventListener('click', () => {
    if (state.playing) go({ playing: false });
    else go({ playing: true, loop: true, view: null, open: null, step: state.step === END ? 0 : state.step });
  });
  ui.tabs.forEach((tab) => tab.addEventListener('click', () => {
    go({ playing: false, view: tab.dataset.view, step: state.step >= START ? END : state.step });
  }));
  ui.cells.forEach((cell, n) => cell.addEventListener('click', () => {
    const images = $('[data-view="images"]').getAttribute('aria-pressed') === 'true';
    go({ playing: false, open: n, step: END, view: images ? 'images' : 'captures' });
    $('.back').focus({ preventScroll: true });
  }));
  $('.back').addEventListener('click', () => {
    const last = state.open;
    go({ playing: false, open: null, step: END });
    ui.cells[last].focus({ preventScroll: true });
  });

  // Before and after.
  const slider = $('.compare input');
  slider.addEventListener('input', () => $('.compare').style.setProperty('--pos', slider.value + '%'));

  // Theme events.
  $('.theme').addEventListener('click', () => {
    const dark = !isDark();
    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch { /* private window */ }
    setTheme(dark);
  });
  systemDark.addEventListener('change', () => { if (!savedTheme()) setTheme(systemDark.matches); });

  // Start: the demo runs only while it is on screen, and stays still with reduced motion.
  const settle = () => { if (calm.matches) go({ step: END, playing: false, view: null, open: null }); };
  calm.addEventListener('change', settle);
  if ('IntersectionObserver' in window) {
    state.visible = false;
    new IntersectionObserver((entries) => {
      state.visible = entries[entries.length - 1].isIntersecting;
      schedule();
    }).observe(demo);
  }
  if (calm.matches) settle(); else go({});
})();
