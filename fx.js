'use strict';

const menu = document.querySelector('.menu');
document.addEventListener('click', event => {
  if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.open) {
    menu.open = false;
    menu.querySelector('summary').focus();
  }
});
document.addEventListener('focusin', event => {
  if (!menu.contains(event.target)) menu.open = false;
});

if (document.querySelector('.opening')) setupStory();

function setupStory() {
  const root = document.documentElement;
  const get = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const small = matchMedia('(max-width:760px)');
  const opening = get('.opening');
  const scan = get('.scan');
  const measure = get('.measure');
  const limits = get('.limits');
  const closing = get('.closing');
  const checks = all('.checks li');
  const rules = all('.rules li');
  const stats = all('.stat').map(el => {
    const value = el.querySelector('[data-start]');
    return {el, value, from: Number(value.dataset.start), to: Number(value.textContent)};
  });
  const cameras = [opening,closing].map(track => {
    const desk = track.querySelector('.desk');
    const canvas = desk.querySelector('canvas');
    canvas.hidden = true;
    canvas.setAttribute('aria-hidden','true');
    desk.after(canvas);
    return {track, desk, canvas, ctx:canvas.getContext('2d'), copy:track.querySelector('.copy'),
      cue:track.querySelector('.cue'), screen:track.querySelector('.screen')};
  });
  if (cameras.some(camera => !camera.ctx)) return;

  const first = get('.desk img');
  const frames = new Map([[1,first]]);
  const clamp = n => Math.max(0,Math.min(n,1));
  const phase = (p,a,b) => clamp((p-a)/(b-a));
  const smooth = p => p*p*(3-2*p);
  const blend = (a,b,t) => a+(b-a)*t;
  const ready = image => image && image.complete && image.naturalWidth;
  let active = false;
  let queued = false;
  let lastWidth, lastHeight;
  let preloadRun = 0;

  function requestFrame(n) {
    if (frames.has(n)) return frames.get(n);
    const image = new Image();
    image.decoding = 'async';
    image.onload = schedule;
    image.src = 'scene/scene-' + String(n).padStart(3,'0') + '.webp';
    frames.set(n,image);
    return image;
  }
  // Load in small batches. A fast jump can request its exact frame ahead of the queue.
  async function preload(run) {
    const stride = small.matches ? 2 : 1;
    for (let i=1+stride; i<=90 && run===preloadRun; i+=4*stride) {
      const batch = [];
      for (let j=i; j<=90 && j<i+4*stride; j+=stride) {
        const image = requestFrame(j);
        if (!image.complete) batch.push(new Promise(resolve => {
          image.addEventListener('load',resolve,{once:true});
          image.addEventListener('error',resolve,{once:true});
        }));
      }
      await Promise.all(batch);
    }
  }
  function frameAt(p) {
    const n = small.matches ? 1+2*Math.round(44*p) : 1+Math.round(89*p);
    const wanted = requestFrame(n);
    if (ready(wanted)) return wanted;
    let closest = first, distance = Infinity;
    for (const [index,image] of frames) {
      if (ready(image) && Math.abs(n-index)<distance) {
        distance = Math.abs(n-index);
        closest = image;
      }
    }
    return closest;
  }
  function fade(el,alpha,rise=0) {
    el.style.opacity = alpha;
    if (rise) el.style.transform = 'translateY('+(1-alpha)*rise+'px)';
  }
  function sizeCamera(camera) {
    const {desk,screen,canvas,ctx} = camera;
    const box = desk.getBoundingClientRect(), bounds = screen.getBoundingClientRect();
    const w = bounds.width, h = bounds.height;
    const pixelRatio = Math.min(devicePixelRatio,1.5,1920/Math.max(w,h));
    canvas.width = Math.round(w*pixelRatio);
    canvas.height = Math.round(h*pixelRatio);
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    camera.box = {w,h,x:box.left-bounds.left,y:box.top-bounds.top,width:box.width};
    camera.drawn = null;
  }
  function paint(camera,p) {
    const {canvas,ctx,box,desk} = camera;
    const show = p>0 && p<1;
    canvas.hidden = !show;
    desk.classList.toggle('playing',p>0);
    if (!show) return;
    const frame = frameAt(smooth(phase(p,0,.9)));
    if (camera.drawn===frame && camera.position===p) return;
    camera.drawn = frame;
    camera.position = p;
    const {w,h,x,y,width} = box;
    const travel = smooth(phase(p,0,.7));
    const zoom = smooth(phase(p,.54,.94));
    const wide = Math.max(w, h*16/9)*1.1;
    // In the last frame the visible monitor occupies x=133..1100, y=0..618.
    const end = Math.max(w/.58,h/.37);
    const dw = blend(blend(width,wide,travel), end,zoom);
    const dh = dw*9/16;
    const dx = blend(blend(x,(w-wide)/2,travel),w/2-end*(small.matches ? .49 : .39),zoom);
    const dy = blend(blend(y,(h-wide*9/16)/2,travel),h/2-end*.19,zoom);
    ctx.clearRect(0,0,w,h);
    ctx.drawImage(frame,dx,dy,dw,dh);
    // Blend the frame's edges into the same navy as the static poster.
    const feather = 1-smooth(phase(p,.67,.8));
    if (feather>0) {
      ctx.globalCompositeOperation='destination-in';
      const vertical = ctx.createLinearGradient(0,dy,0,dy+dh);
      vertical.addColorStop(0,'rgba(0,0,0,'+(1-feather)+')');
      vertical.addColorStop(.1,'black');
      vertical.addColorStop(.96,'black');
      vertical.addColorStop(1,'rgba(0,0,0,'+(1-feather)+')');
      ctx.fillStyle=vertical;
      ctx.fillRect(0,0,w,h);
      if (!small.matches) {
        const left = ctx.createLinearGradient(dx,0,dx+dw*.1,0);
        left.addColorStop(0,'rgba(0,0,0,'+(1-feather)+')');
        left.addColorStop(1,'black');
        ctx.fillStyle=left;
        ctx.fillRect(0,0,w,h);
      }
      ctx.globalCompositeOperation='source-over';
    }
  }
  function cameraScene(camera,p,visibility = 1-smooth(phase(p,.85,1))) {
    const alpha = 1-smooth(phase(p,.015,.195));
    fade(camera.copy,alpha, -24);
    camera.copy.style.pointerEvents = alpha<.1 ? 'none' : '';
    if (camera.cue) {
      fade(camera.cue,alpha);
      camera.cue.style.pointerEvents = alpha<.1 ? 'none' : '';
    }
    paint(camera,p);
    fade(camera.canvas,visibility);
  }
  function render() {
    queued = false;
    if (!active) return;
    const height = cameras[0].box.h;
    const position = track => {
      const rect = track.getBoundingClientRect();
      return clamp(-rect.top/(rect.height-height));
    };
    const intro = position(opening), reading = position(scan), scores = position(measure);
    const ruleTop = limits.getBoundingClientRect().top;
    const outro = closing.getBoundingClientRect();
    const end = phase(-outro.top,-height*.55,outro.height-height);
    cameraScene(cameras[0],intro);
    cameraScene(cameras[1],1-end,smooth(phase(end,0,.18)));
    fade(scan.firstElementChild,smooth(phase(intro,.89,1)));
    checks.forEach((item,i) => {
      const emphasis = clamp(1-Math.abs(reading*2.65-i));
      item.style.transform = 'translateX('+emphasis*10+'px)';
      fade(item, .72+.28*Math.max(emphasis,phase(reading,.85,1)));
    });
    // Fade the old result out completely before introducing the next one.
    stats.forEach(({el,value,from,to},i) => {
      const t = smooth(i ? phase(scores,.58,.87) : phase(scores,.04,.34));
      const next = blend(from,to,t).toFixed(1);
      if (value.textContent!==next) value.textContent=next;
      const visible = i ? phase(scores,.5,.55) : 1-phase(scores,.45,.5);
      fade(el,smooth(visible),i ? 28 : -28);
    });
    rules.forEach((rule,i) => {
      const reveal = smooth(phase(-ruleTop/height,-.42+i*.18,-.16+i*.18));
      fade(rule,reveal,18);
    });
  }
  function schedule() {
    if (!active || queued) return;
    queued = true;
    requestAnimationFrame(render);
  }
  function reset() {
    active = false;
    ++preloadRun;
    root.classList.remove('motion');
    for (const {canvas,desk} of cameras) {
      canvas.hidden = true;
      desk.classList.remove('playing');
    }
    for (const el of all('main [style]')) el.removeAttribute('style');
    for (const {value,to} of stats) value.textContent=to.toFixed(1);
  }
  function layout() {
    lastWidth=innerWidth;
    lastHeight=innerHeight;
    reset();
    if (reduced.matches || !ready(first) || innerWidth>innerHeight*2) return;
    root.classList.add('motion');
    // Short windows and enlarged text get the full, flowing reading layout.
    const cramped = all('.journey').some(track => {
      const screen = track.firstElementChild;
      return screen.scrollHeight>screen.clientHeight+2;
    });
    if (cramped) { reset(); return; }
    cameras.forEach(sizeCamera);
    active = true;
    render();
    preload(preloadRun);
  }
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',() => {
    // Mobile browser controls resize the visual viewport while svh stays stable.
    if (lastWidth!==innerWidth || (lastHeight!==innerHeight &&
      (!active || !small.matches || cameras[0].screen.offsetHeight!==Math.round(cameras[0].box.h)))) layout();
  });
  reduced.addEventListener('change',layout);
  for (const {track} of cameras) {
    track.addEventListener('focusin',event => {
      if (active && event.target.matches(':focus-visible')) {
        track.scrollIntoView({block:track===opening ? 'start' : 'end'});
      }
    });
  }
  function start() {
    layout();
    const target = document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView();
  }
  if (first.complete) start();
  else first.addEventListener('load',start,{once:true});
  document.fonts.ready.then(() => {
    if (ready(first) && document.fonts.status === "loaded") layout();
  });
}
