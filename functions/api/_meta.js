// API de Conversões da Meta: manda o evento direto do servidor, junto com o do navegador.
// Variável no Cloudflare Pages: META_CAPI_TOKEN (secret). Sem ela, não faz nada.
// O mesmo event_id vai no navegador (fbq) e aqui, para a Meta não contar duas vezes.
export const PIXEL_ID = '1092529532199880';

const sha = async (s) => {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
};
const cookie = (req, k) => {
  const m = (req.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + k + '=([^;]+)'));
  return m ? decodeURIComponent(m[1]) : undefined;
};

export async function sendMetaEvent(env, request, { name, eventId, url, email, phone, firstName }) {
  if (!env.META_CAPI_TOKEN) return { skipped: true };
  const ud = {
    client_ip_address: request.headers.get('cf-connecting-ip') || undefined,
    client_user_agent: request.headers.get('user-agent') || undefined,
    fbp: cookie(request, '_fbp'),
    fbc: cookie(request, '_fbc')
  };
  if (!ud.fbc && url) { try { const c = new URL(url).searchParams.get('fbclid'); if (c) ud.fbc = `fb.1.${Date.now()}.${c}`; } catch (e) { /* url ruim */ } }
  if (email) ud.em = [await sha(String(email).trim().toLowerCase())];
  if (phone) { const p = String(phone).replace(/\D/g, ''); if (p.length >= 10) ud.ph = [await sha(p.startsWith('55') && p.length > 11 ? p : '55' + p)]; }
  if (firstName) ud.fn = [await sha(String(firstName).trim().split(/\s+/)[0].toLowerCase())];
  ud.country = [await sha('br')];
  const body = { data: [{ event_name: name, event_time: Math.floor(Date.now() / 1000), event_id: eventId || undefined, action_source: 'website', event_source_url: url || undefined, user_data: ud }] };
  if (env.META_TEST_CODE) body.test_event_code = env.META_TEST_CODE;
  const r = await fetch(`https://graph.facebook.com/v21.0/${PIXEL_ID}/events?access_token=${encodeURIComponent(env.META_CAPI_TOKEN)}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body)
  });
  return { ok: r.ok, status: r.status };
}
