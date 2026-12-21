// Aviso de cookies (LGPD). O Pixel da Meta começa "revogado" e só envia dados depois do "Aceitar".
const KEY = 'nz_consent';
const get = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
const set = (v) => { try { localStorage.setItem(KEY, v); } catch (e) { /* navegador sem storage */ } };

function apply(v) {
  if (window.fbq) window.fbq('consent', v === 'granted' ? 'grant' : 'revoke');
}

function show() {
  if (document.getElementById('nz-consent')) return;
  const box = document.createElement('div');
  box.id = 'nz-consent';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'Aviso de cookies');
  box.innerHTML = `
    <p class="nzc-t">Usamos cookies para o site funcionar e, se você aceitar, para medir nossos anúncios no Instagram e no Facebook. <a href="/politica-de-privacidade/">Política de privacidade</a></p>
    <div class="nzc-b">
      <button type="button" data-v="denied">SÓ ESSENCIAIS</button>
      <button type="button" data-v="granted" class="nzc-ok">ACEITAR</button>
    </div>`;
  const css = document.createElement('style');
  css.textContent = `
    #nz-consent{position:fixed;left:16px;bottom:16px;z-index:2147483000;max-width:380px;padding:18px;border-radius:12px;background:#111;border:1px solid #3A3936;color:#ECEAE5;box-shadow:0 12px 40px rgba(0,0,0,.28);font-family:'Inter Tight',system-ui,sans-serif}
    #nz-consent .nzc-t{margin:0 0 14px;font-size:14px;line-height:1.5}
    #nz-consent a{color:#ECEAE5;text-decoration:underline}
    #nz-consent .nzc-b{display:flex;gap:8px}
    #nz-consent button{flex:1;min-height:44px;padding:0 14px;border-radius:999px;border:1px solid #4A4946;background:transparent;color:#ECEAE5;font-family:'IBM Plex Mono',monospace;font-size:12px;letter-spacing:.04em;cursor:pointer}
    #nz-consent button.nzc-ok{background:#E82600;border-color:#E82600;color:#000}
    #nz-consent button:focus-visible{outline:2px solid #F5492B;outline-offset:2px}
    @media (max-width:560px){#nz-consent{left:8px;right:8px;bottom:8px;max-width:none}}`;
  document.head.appendChild(css);
  document.body.appendChild(box);
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-v]');
    if (!b) return;
    set(b.dataset.v); apply(b.dataset.v); box.remove();
  });
}

function addFooterLink() {
  document.querySelectorAll('a[href="/politica-de-privacidade/"]').forEach((a) => {
    if (a.closest('#nz-consent') || a.nextElementSibling?.dataset?.nzCookies) return;
    const c = a.cloneNode(false);
    c.removeAttribute('href'); c.setAttribute('role', 'button'); c.setAttribute('tabindex', '0');
    c.dataset.nzCookies = '1'; c.textContent = 'COOKIES'; c.style.cursor = 'pointer'; c.style.marginLeft = '16px';
    const open = (e) => { e.preventDefault(); show(); };
    c.addEventListener('click', open); c.addEventListener('keydown', (e) => { if (e.key === 'Enter') open(e); });
    a.insertAdjacentElement('afterend', c);
  });
}

export function startConsent() {
  const v = get();
  apply(v);
  if (!v) show();
  addFooterLink();
}
export { addFooterLink };
