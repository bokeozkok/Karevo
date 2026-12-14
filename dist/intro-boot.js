'use strict';
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'karevo:intro-lens-v3';
  let seen = false;
  try { seen = sessionStorage.getItem(key) === '1'; } catch {}
  if (seen || reduced.matches || document.hidden) return;
  const root = document.documentElement;
  const began = performance.now();
  root.classList.add('is-intro');
  let active = true, timer;
  function finish() {
    if (!active) return;
    active = false;
    clearTimeout(timer);
    root.classList.remove('is-intro');
    document.removeEventListener('visibilitychange', visibility);
    reduced.removeEventListener?.('change', motion);
    window.dispatchEvent(new Event('karevo:intro-finished'));
  }
  function visibility() { if (document.hidden) finish(); }
  function motion() { if (reduced.matches) finish(); }
  document.addEventListener('visibilitychange', visibility);
  reduced.addEventListener?.('change', motion);
  timer = setTimeout(finish, 1500);
  window.karevoIntro = {
    active: () => active,
    timeLeft: () => 1500 - (performance.now() - began),
    remember: () => { try { sessionStorage.setItem(key, '1'); } catch {} },
    finish
  };
})();
