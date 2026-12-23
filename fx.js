'use strict';
// Nothing here listens to scrolling. The browser scrolls on its own, that is what keeps it smooth.
document.documentElement.classList.add('js');

const menu = document.querySelector('.menu');
if (menu) {
  document.addEventListener('click', e => { if (!menu.contains(e.target) || e.target.closest('a')) menu.open = false; });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
  });
}

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Counts from the old value to the new one
function count(el, from, to, ms = 1100) {
  const digits = (String(to).split('.')[1] || '').length;
  if (calm) { el.textContent = to.toFixed(digits); return; }
  const start = performance.now();
  requestAnimationFrame(function step(now) {
    const t = Math.min(Math.max((now - start) / ms, 0), 1);
    el.textContent = (from + (to - from) * (1 - (1 - t) ** 3)).toFixed(digits);
    if (t < 1) requestAnimationFrame(step);
  });
}

const parts = document.querySelectorAll('.in');
if ('IntersectionObserver' in window) {
  const watch = new IntersectionObserver(list => {
    for (const x of list) if (x.isIntersecting) {
      watch.unobserve(x.target);
      x.target.classList.add('seen');
      x.target.querySelectorAll('[data-from]').forEach(n => count(n, Number(n.dataset.from), Number(n.textContent)));
    }
  }, {rootMargin: '0px 0px -8% 0px'});
  parts.forEach(x => watch.observe(x));
  // What repeats rests while nobody can see it
  const live = new IntersectionObserver(list => list.forEach(x => x.target.classList.toggle('on-screen', x.isIntersecting)));
  document.querySelectorAll('.live').forEach(x => live.observe(x));
} else {
  parts.forEach(x => x.classList.add('seen'));
  document.querySelectorAll('.live').forEach(x => x.classList.add('on-screen'));
}

const wait = ms => new Promise(done => setTimeout(done, calm ? 0 : ms));
function replay(el, name) { el.classList.remove(name); void el.offsetWidth; el.classList.add(name); }

// Try it: the example card finishes its last three fixes
const card = document.querySelector('.app-card'), tryIt = card && card.querySelector('.try');
if (tryIt) {
  tryIt.hidden = false;
  const number = card.querySelector('b'), title = card.querySelector('h3'), say = card.querySelector('.say'), label = tryIt.querySelector('span');
  const first = [title.textContent, say.textContent, label.textContent];
  const rest = [...card.querySelectorAll('.off')];
  let done = false;
  tryIt.addEventListener('click', async () => {
    tryIt.disabled = true;
    if (done) {
      rest.forEach(x => x.setAttribute('class', 'off'));
      number.textContent = 7;
      [title.textContent, say.textContent, label.textContent] = first;
    } else {
      label.textContent = 'Working…';
      for (const [i, x] of rest.entries()) { await wait(420); x.setAttribute('class', 'on new'); number.textContent = 8 + i; }
      await wait(250);
      title.textContent = 'All 10 done';
      say.textContent = 'Now play a match and see if it helped. This was an example, nothing on your device changed.';
      label.textContent = 'Show it again';
      replay(card, 'jolt');
    }
    done = !done;
    tryIt.disabled = false;
  });
}

// Try it: Undo rewinds the example result
const result = document.querySelector('.result'), undo = result && result.querySelector('.undo');
if (undo) {
  const title = result.querySelector('h3'), text = result.querySelector('p'), label = undo.querySelector('span');
  const first = [title.textContent, text.textContent, label.textContent];
  let back = false;
  undo.addEventListener('click', async () => {
    undo.disabled = true;
    if (!back) {
      replay(result, 'rewind');
      await wait(740);
      result.classList.remove('rewind');
      title.textContent = 'Put back';
      text.textContent = 'The old settings are on again. Play another match to check.';
      label.textContent = 'Show it again';
      replay(result, 'jolt');
    } else [title.textContent, text.textContent, label.textContent] = first;
    back = !back;
    result.classList.toggle('back', back);
    undo.disabled = false;
  });
}

// NEXUS is a Windows file. On a phone the useful button is the one that gets the link to the PC.
const phone = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
if (phone) {
  document.querySelectorAll('[data-pc]').forEach(x => { x.hidden = true; });
  document.querySelectorAll('[data-phone]').forEach(x => { x.hidden = false; });
}
const address = 'https://theduoboy.github.io/nexus-download/download.html';
document.querySelectorAll('.send').forEach(button => button.addEventListener('click', async () => {
  const told = button.closest('.actions').querySelector('.told');
  if (navigator.share) {
    try { await navigator.share({title: 'NEXUS for Windows', text: 'Open this on my PC:', url: address}); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(address); told.textContent = 'Link copied! Send it to yourself and open it on your PC.'; }
  catch { told.innerHTML = 'On your PC, open <b>theduoboy.github.io/nexus-download</b>'; }
}));

// The video is only downloaded when somebody wants to see it.
const play = document.querySelector('.play');
if (play) play.addEventListener('click', e => {
  e.preventDefault();
  const video = document.createElement('video');
  video.src = 'media/nexus-2.2.0.mp4';
  video.poster = 'shots/video-720.webp';
  video.controls = video.playsInline = video.autoplay = true;
  play.parentElement.replaceChildren(video);
  video.focus();
  video.play().catch(() => {});
});
