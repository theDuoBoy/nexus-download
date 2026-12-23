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

const parts = document.querySelectorAll('.in');
if ('IntersectionObserver' in window) {
  const watch = new IntersectionObserver(list => {
    for (const x of list) if (x.isIntersecting) { x.target.classList.add('seen'); watch.unobserve(x.target); }
  }, {rootMargin: '0px 0px -6% 0px'});
  parts.forEach(x => watch.observe(x));
} else parts.forEach(x => x.classList.add('seen'));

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
