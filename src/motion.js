// Camada de movimento do site (não existe no canvas): rolagem suave, cursor,
// entrada dos blocos, livro 3D de "Outros trabalhos", topo fixo e símbolo 3D.
import Lenis from 'lenis';

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = window.matchMedia('(pointer: fine)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function css(text) { const s = document.createElement('style'); s.textContent = text; document.head.appendChild(s); }

export function startMotion() {
  css(`
  .rv{opacity:0;transform:translate3d(0,36px,0);transition:opacity 1s cubic-bezier(.2,.7,.2,1),transform 1s cubic-bezier(.2,.7,.2,1)}
  .rv.in{opacity:1;transform:none}
  .rv-img{overflow:hidden}
  .rv-img img{transform:scale(1.08);transition:transform 1.4s cubic-bezier(.2,.7,.2,1)}
  .rv-img.in img{transform:scale(1)}
  html.lenis,html.lenis body{height:auto}.lenis.lenis-smooth{scroll-behavior:auto !important}
  .nz-cur{position:fixed;left:0;top:0;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:#ECEAE5;mix-blend-mode:difference;pointer-events:none;z-index:9999;transition:width .25s,height .25s,margin .25s,opacity .25s;opacity:0}
  .nz-cur.on{opacity:1}.nz-cur.big{width:56px;height:56px;margin:-28px 0 0 -28px}
  @media (pointer:fine){html.has-cur,html.has-cur a,html.has-cur button{cursor:none}}
  html.has-cur input,html.has-cur textarea,html.has-cur select{cursor:text}
  `);

  // 0. cabeçalho de vidro fosco, fixo no topo
  css(`[data-dc]:not([data-dc="Rodape"]) > div > header{position:sticky !important;top:0;z-index:50;background:rgba(17,17,17,.5) !important;-webkit-backdrop-filter:blur(40px) saturate(1.3);backdrop-filter:blur(40px) saturate(1.3)}
  .nz-head.fx{position:fixed !important;top:0;left:0;right:0;z-index:60;background:rgba(17,17,17,.45) !important;-webkit-backdrop-filter:blur(40px) saturate(1.3);backdrop-filter:blur(40px) saturate(1.3);font-family:'IBM Plex Mono',ui-monospace,monospace;color:#ECEAE5;box-sizing:border-box}
  .nz-head.fx a{color:#ECEAE5;text-decoration:none}.nz-head.fx a:hover{color:#F5492B}
  .glow{position:absolute;left:4%;right:4%;z-index:-1;border-radius:8px;filter:blur(48px) saturate(1.3);opacity:.55;pointer-events:none;background-size:cover;background-position:center;transform:translateY(24px)}
  main article.card{position:relative;isolation:isolate}`);

  // brilho desfocado atrás das fotos dos cases (como na referência)
  const glows = () => document.querySelectorAll('main article.card').forEach((art) => {
    const img = art.querySelector('img'); if (!img) return;
    const box = img.closest('a, .duo') || img;
    let g = art.querySelector(':scope > .glow');
    if (!g) { g = document.createElement('div'); g.className = 'glow'; g.setAttribute('aria-hidden', 'true'); g.style.backgroundImage = `url("${img.currentSrc || img.src}")`; art.prepend(g); }
    const top = box.getBoundingClientRect().top - art.getBoundingClientRect().top;
    g.style.top = top + 'px'; g.style.height = box.offsetHeight + 'px';
  });
  glows(); addEventListener('resize', glows); addEventListener('load', glows);

  // 1. rolagem suave
  let lenis = null;
  if (!reduce) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      const t = document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)));
      if (t) { e.preventDefault(); e.stopImmediatePropagation(); lenis.scrollTo(t, { offset: -16 }); history.replaceState(null, '', a.getAttribute('href')); }
    }, true);
  }

  // 2. cursor
  if (fine && !reduce) {
    const c = document.createElement('div'); c.className = 'nz-cur'; c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c); document.documentElement.classList.add('has-cur');
    let x = -100, y = -100, cx = x, cy = y;
    addEventListener('mousemove', (e) => { x = e.clientX; y = e.clientY; c.classList.add('on'); const t = e.target.closest && e.target.closest('a,button,[role=button],label,summary'); c.classList.toggle('big', !!t); }, { passive: true });
    document.addEventListener('mouseleave', () => c.classList.remove('on'));
    const loop = () => { cx += (x - cx) * 0.22; cy += (y - cy) * 0.22; c.style.transform = `translate3d(${cx}px,${cy}px,0)`; requestAnimationFrame(loop); };
    loop();
  }

  // 3. entrada dos blocos
  if (!reduce && 'IntersectionObserver' in window) {
    const sel = ['main article', 'main section h2', 'main .rowl', 'main figure', 'main .duo', 'main .card', 'main section > .wrap > p',
      'main section > .wrap > div > img', '[data-dc^="Case"] main > section > div', '[data-dc="Blog"] .cards > *', '.ow-foot'].join(',');
    const vh = innerHeight;
    const els = [...document.querySelectorAll(sel)].filter((el) => el.getBoundingClientRect().top > vh * 0.9);
    const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach((el) => { el.classList.add('rv'); if (el.querySelector(':scope > img, :scope > a > img') && el.tagName !== 'ARTICLE') el.classList.add('rv-img'); io.observe(el); });
  }

  // 4. outros trabalhos: páginas presas no centro; gira com a rolagem e arrastando
  const ow = document.querySelector('.ow');
  if (ow && !reduce) {
    const stage = ow.querySelector('.ow-stage');
    const spin = ow.querySelector('.spin');
    const wl = ow.querySelector('.ow-w.l'), wr = ow.querySelector('.ow-w.r');
    let drag = 0, vel = 0, cur = 0, down = false, lastX = 0, moved = 0, last = performance.now();
    stage.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; down = true; moved = 0; lastX = e.clientX; vel = 0; stage.setPointerCapture(e.pointerId); stage.style.cursor = 'grabbing'; });
    stage.addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx); drag += dx * 0.35; vel = dx * 0.35; });
    const up = () => { down = false; stage.style.cursor = ''; };
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    // depois de arrastar, o clique não abre o case
    stage.addEventListener('click', (e) => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);
    const tick = (now) => {
      const dt = Math.min(64, now - last); last = now;
      if (!down && Math.abs(vel) > 0.01) { drag += vel; vel *= Math.pow(0.9, dt / 16); }
      const r = ow.getBoundingClientRect();
      const p = clamp((innerHeight - r.top) / (innerHeight + r.height), 0, 1);
      const target = 135 + (p - 0.5) * 300 + drag;
      cur += (target - cur) * (1 - Math.pow(0.004, dt / 1000));
      spin.style.transform = `rotateX(10deg) rotateY(${cur}deg)`;
      const spread = 1 - smooth(0.12, 0.5, p);
      const off = spread * innerWidth * 0.3;
      if (wl) wl.style.transform = `translate3d(${-off}px,-50%,0)`;
      if (wr) wr.style.transform = `translate3d(${off}px,-50%,0)`;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // 5. topo fixo na home: a lista de cases sobe por cima da primeira dobra
  const home = document.querySelector('[data-dc="Home"]');
  if (home && innerWidth > 760) {
    // o menu do topo vira uma cópia fixa fora da primeira dobra, para ficar por cima de tudo
    const orig = home.querySelector('.nz-head');
    if (orig) {
      const fx = orig.cloneNode(true); fx.classList.add('fx'); fx.removeAttribute('id');
      fx.querySelectorAll('.nz-menu').forEach((b) => b.remove());
      const wrap = document.createElement('div'); wrap.setAttribute('data-dc', 'Main'); wrap.style.display = 'contents'; wrap.appendChild(fx); document.body.appendChild(wrap);
      orig.style.visibility = 'hidden';
      const pill = () => { const a = orig.querySelectorAll('span'), b = fx.querySelectorAll('span'); a.forEach((x, i) => { if (b[i] && b[i].textContent !== x.textContent) b[i].textContent = x.textContent; }); };
      setInterval(pill, 5000);
    }
    // a primeira dobra some quando a lista de cases já cobriu a tela, para não reaparecer no fim
    const heroEl = home.querySelector('[data-dc="Main"] > div:first-child');
    const mainEl = home.querySelector('main');
    if (heroEl && mainEl) {
      const hide = () => { heroEl.style.visibility = mainEl.getBoundingClientRect().top < -40 ? 'hidden' : ''; };
      addEventListener('scroll', hide, { passive: true }); hide();
    }
    css(`[data-dc="Home"] [data-dc="Main"] > div:first-child{position:sticky !important;top:0}
    [data-dc="Home"] main{position:relative;z-index:1;background-color:#111111;background-image:radial-gradient(#34332F 1px,transparent 1px);background-size:16px 16px;box-shadow:0 -24px 60px rgba(0,0,0,.45)}`);
  }

}
