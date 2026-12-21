import { sendMetaEvent } from './_meta.js';
// Inscrição na newsletter: guarda o e-mail na lista da Brevo.
// Variáveis no Cloudflare Pages (Settings › Variables and Secrets):
//   BREVO_API_KEY (secret), BREVO_LIST_ID (número da lista "Newsletter").
const ok = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;

export async function addToBrevo(env, email, origem) {
  if (!env.BREVO_API_KEY || !env.BREVO_LIST_ID) return { ok: false, status: 500, msg: 'brevo não configurada' };
  const r = await fetch('https://api.brevo.com/v3/contacts', {
    method: 'POST',
    headers: { 'api-key': env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ email, listIds: [Number(env.BREVO_LIST_ID)], updateEnabled: true, attributes: origem ? { ORIGEM: String(origem).slice(0, 200) } : undefined })
  });
  if (r.ok || r.status === 204) return { ok: true };
  const t = await r.text();
  // atributo ORIGEM ainda não criado na Brevo: tenta de novo sem ele
  if (origem && /attribute/i.test(t)) return addToBrevo(env, email, null);
  return { ok: false, status: 502, msg: 'brevo ' + r.status };
}

export async function onRequestPost({ request, env }) {
  let d;
  try { d = await request.json(); } catch (e) { return new Response('json inválido', { status: 400 }); }
  const email = String((d && d.email) || '').trim().toLowerCase().slice(0, 200);
  if (!ok.test(email)) return new Response('e-mail inválido', { status: 400 });
  if (d.site) return new Response('ok'); // armadilha anti-robô
  let origem = '';
  try { origem = new URL(d.origem || '').pathname; } catch (e) { /* sem origem */ }
  const r = await addToBrevo(env, email, origem);
  if (r.ok) { try { if (d.mkt) await sendMetaEvent(env, request, { name: 'Subscribe', eventId: String(d.eventId || '').slice(0, 64), url: d.origem, email }); } catch (e) { /* não trava */ } }
  return r.ok ? new Response('ok') : new Response(r.msg, { status: r.status });
}
