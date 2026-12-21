import React from 'react';
import { hydrateRoot, createRoot } from 'react-dom/client';
import { createRuntime } from './runtime.js';
import { mapHref, mapStr, routes } from './site.js';
import { startMotion } from './motion.js';
import { startNewsletter } from './newsletter.js';
import { startConsent, addFooterLink } from './consent.js';

export function boot(components) {
  const rt = createRuntime({ components, mapHref, mapStr, routes });
  const cfg = window.__DC || {};
  const C = rt.getComponent(cfg.name);
  const el = document.getElementById('root');
  const node = React.createElement(C, { __init: cfg.init || null });
  if (el.firstChild) hydrateRoot(el, node, { onRecoverableError: () => {} });
  else createRoot(el).render(node);
  requestAnimationFrame(() => setTimeout(startMotion, 0));
  requestAnimationFrame(() => {
    startNewsletter(); startConsent();
    let t; new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => { startNewsletter(); addFooterLink(); }, 200); }).observe(document.body, { childList: true, subtree: true });
  });
  // links internos para âncoras: rolagem suave sem trocar de página
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    const t = document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)));
    if (t) { e.preventDefault(); t.scrollIntoView({ behavior: 'smooth', block: 'start' }); history.replaceState(null, '', a.getAttribute('href')); }
  });
}
