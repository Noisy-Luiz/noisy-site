// Liga os campos "Assine a newsletter" do site ao /api/newsletter.
export function startNewsletter() {
  document.querySelectorAll('input[type="email"][id^="nl-"]').forEach((input) => {
    const box = input.closest('form') || input.parentElement.closest('div:has(button)') || input.parentElement;
    const btn = box.querySelector('button');
    const check = box.querySelector('input[type="checkbox"]');
    if (!btn || btn.dataset.nl) return;
    btn.dataset.nl = '1';
    const msg = document.createElement('p');
    msg.setAttribute('role', 'status');
    msg.setAttribute('aria-live', 'polite');
    msg.style.cssText = 'margin:0;font-size:12px;line-height:1.5;min-height:0';
    (check ? check.closest('label') : btn).insertAdjacentElement('afterend', msg);
    const say = (t, bad) => { msg.textContent = t; msg.style.color = bad ? '#F5492B' : 'inherit'; };
    const send = async (e) => {
      if (e) e.preventDefault();
      const email = input.value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) { say('Confere o e-mail, parece que falta alguma coisa.', true); input.focus(); return; }
      if (check && !check.checked) { say('Marque a caixa de consentimento para assinar.', true); check.focus(); return; }
      const evId = 'sub-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      const label = btn.textContent; btn.disabled = true; btn.textContent = 'ENVIANDO…'; say('');
      try {
        const r = await fetch('/api/newsletter', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, origem: location.href, eventId: evId, mkt: (() => { try { return localStorage.getItem('nz_consent') === 'granted'; } catch (e) { return false; } })() }) });
        if (!r.ok) throw new Error(r.status);
        input.value = ''; if (check) check.checked = false;
        btn.textContent = 'ASSINADO ✓';
        say('Pronto. A próxima carta chega no seu e-mail.');
        if (window.fbq) window.fbq('track', 'Subscribe', {}, { eventID: evId });
      } catch (err) {
        btn.disabled = false; btn.textContent = label;
        say('Não deu certo agora. Tenta de novo em instantes.', true);
      }
    };
    btn.addEventListener('click', send);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(e); });
    const f = input.closest('form'); if (f) f.addEventListener('submit', send);
  });
}
