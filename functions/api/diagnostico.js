import { addToBrevo } from './newsletter.js';
import { sendMetaEvent } from './_meta.js';
// Recebe o diagnóstico do site e cria um card no ClickUp (CRM › Funil Comercial › Jornada do cliente).
// Precisa da variável de ambiente CLICKUP_TOKEN no Cloudflare Pages (Settings › Variables and Secrets).
const LIST_ID = '1400470000006484';
const RESPONSAVEL = 90800828; // Noisy Studio (noisystudioo@gmail.com): todo lead novo cai atribuído a esta conta
const F = {
  empresa: 'eb402aa6-1a9e-4557-ba72-7c9874bc841f',
  email: 'b755ed4c-0c28-4272-a042-d26d6ed05cbb',
  whatsapp: 'd5762483-afc8-4cf2-a0e3-e05bcf0fdb58',
  site: '8db20e9c-df5c-47b1-9c21-7f7e79fcc18c',
  dor: '9f94ba06-c7e7-4d0b-8215-827ce305cb39',
  publico: 'a2ca80f6-cbb1-4060-b35f-916c62dd34ce',
  utm: '6ba9646e-55f6-4296-9252-f56ea60c2dec',
  newsletter: '27eb541c-4e2e-44b2-89b8-f7f0d9137f92'
};
// pergunta do formulário → campo suspenso do ClickUp (opções com o mesmo nome)
const DROP = {
  'Em qual segmento ela está?': ['bcca8b5a-8401-4598-8e22-7bd0024d76c5', { 'Igreja ou ministério': 'bbcd445a-462c-4242-acfc-58737d389d22', 'Artista ou música': 'edbe1631-2a0d-4f63-abe8-e104d4e95ba0', 'Consultoria ou mentoria': 'fad217b9-0a9f-4c54-822f-efb7f8a4a92e', 'Logística': 'd933761f-0051-47de-9dc7-a4ba42ea9741', 'Academia ou fitness': 'b394637b-e822-4e08-abca-d6f04221f8f8', 'Tecnologia ou startup': '5b017691-71bb-48f7-8bd8-0972946339c2', 'Outro': 'e28b4eb4-b02e-4292-9ac9-c7994dd32686' }],
  'Do que você precisa?': ['bc74e859-8338-46cc-8751-57399abdc974', { 'Branding completo': 'ba166412-719e-45f9-8c47-6f1c70e6cd1d', 'Identidade visual': 'b066110a-0698-49f0-8186-2afbd1660d3f', 'Logo': '83e71277-77c5-4005-8f68-12078e8cbbc1', 'Rebranding': 'c8a45edf-d8df-41e2-90ab-e16c44c97a23', 'Ainda não sei': '28620814-ae76-4250-a370-aeb54cae87ae' }],
  'Em que momento está o seu negócio?': ['aa3df2a6-e47b-4b78-864c-7dedb9f9601a', { 'Começando': 'cfc9837c-aeba-47e6-8175-977748f6dc94', 'Crescendo': '1014a8d9-e494-45fc-8d83-0d367a77589a', 'Mudando de posicionamento': 'cb38acdb-3ffe-4273-b870-36a5c8c6b8bc' }],
  'Para quando você precisa?': ['2d739acd-cbce-4d1a-8ebd-e9157a3bf080', { 'Até 1 mês': 'bcef2a04-0f61-4c2a-b3c3-a0bec2f0c869', 'De 1 a 3 meses': '7abc6a62-9169-4e41-a1c4-2aad44537770', 'Sem pressa': '3929e612-f5ae-4a0d-a7b2-5d9162520437' }],
  'O que você já tem de marca hoje?': ['e975a8eb-b642-45b5-9805-bf794cfe9fd0', { 'Nada ainda': '7d0330fd-2043-4aed-bb3c-0f2f36476fe5', 'Só o logo': '2465c487-066a-445d-8c4a-01746c163d6d', 'Logo e cores': 'bed90d76-c5de-4ee9-8920-73ed681b906b', 'Manual completo': 'ae66d2fa-d3b5-4a2f-9752-2d721b787268' }],
  'Como você conheceu a Noisy?': ['01a111c1-fffd-4072-964e-a03e2ec93fdd', { 'Pesquisa no Google': '1c5c257e-0698-4011-a92e-1feba73ad3bf', 'Google Maps ou Perfil da Empresa': 'ea45fba0-40bf-4539-ad3a-d94fb9f7e89f', 'Anúncio no Instagram ou Facebook': '81be93a5-44d0-47ef-895c-37d7977b3d1a', 'Instagram': '0f253a40-1cde-401f-9b5f-52678cb567ee', 'Indicação': '8de62e74-4d37-4e0c-b422-c233d92ace0c', 'IA (ChatGPT, Gemini, outras)': '37554958-ec59-4fb9-a8f3-dd56245c3148', 'Outro': '496cc297-f7f8-4573-9a04-37a21680a544' }]
};

const cut = (s, n) => String(s == null ? '' : s).slice(0, n);

export async function onRequestPost({ request, env }) {
  let d;
  try { d = JSON.parse(await request.text()); } catch (e) { return new Response('json inválido', { status: 400 }); }
  if (!d || !d.nome || !d.consentimento) return new Response('faltam dados', { status: 400 });
  if (!env.CLICKUP_TOKEN) return new Response('sem token', { status: 500 });

  const resp = Array.isArray(d.respostas) ? d.respostas.slice(0, 30) : [];
  const byQ = Object.fromEntries(resp.map((r) => [cut(r.pergunta, 200), cut(r.resposta, 2000)]));
  const cf = [];
  const put = (id, value) => { if (value !== undefined && value !== null && value !== '') cf.push({ id, value }); };
  put(F.empresa, cut(d.empresa, 200));
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email || '')) put(F.email, cut(d.email, 200));
  const digits = String(d.whatsapp || '').replace(/\D/g, '');
  if (digits.length >= 10) put(F.whatsapp, '+' + (digits.startsWith('55') && digits.length > 11 ? digits : '55' + digits));
  const link = String(d.link || '').trim();
  if (/^(https?:\/\/|www\.)/i.test(link)) put(F.site, link.startsWith('http') ? link : 'https://' + link);
  else if (/^@?[\w.]{2,30}$/.test(link)) put(F.site, 'https://instagram.com/' + link.replace(/^@/, ''));
  put(F.dor, byQ['O que mais te incomoda na sua marca hoje?']);
  put(F.publico, byQ['Quem você quer atrair que hoje não chega até você?']);
  put(F.newsletter, !!d.newsletter);
  try {
    const u = new URL(d.origem || '');
    const utm = ['utm_source', 'utm_medium', 'utm_campaign'].map((k) => u.searchParams.get(k)).filter(Boolean).join(' / ');
    put(F.utm, cut(utm || (d.referencia ? 'ref: ' + d.referencia : 'direto'), 200));
  } catch (e) { /* sem origem */ }
  for (const q in DROP) { const [id, opts] = DROP[q]; const v = opts[byQ[q]]; if (v) put(id, v); }

  const md = ['**Diagnóstico de marca enviado pelo site**', '', ...resp.map((r) => `**${cut(r.pergunta, 200)}**  \n${cut(r.resposta, 2000) || '—'}`),
    '', `Página: ${cut(d.origem, 500)}`, `Veio de: ${cut(d.referencia, 500) || '—'}`, `Consentimento LGPD: sim · Newsletter: ${d.newsletter ? 'sim' : 'não'}`].join('\n');

  const task = { name: `${cut(d.nome, 80)}${d.empresa ? ' · ' + cut(d.empresa, 80) : ''}`, markdown_description: md, status: 'novo lead', tags: ['diagnóstico', 'site'], custom_fields: cf, assignees: [RESPONSAVEL] };
  const send = (t) => fetch(`https://api.clickup.com/api/v2/list/${LIST_ID}/task`, {
    method: 'POST',
    headers: { Authorization: env.CLICKUP_TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify(t)
  });
  let r = await send(task);
  // se o responsável não puder ser atribuído, o lead entra mesmo assim, sem responsável
  if (!r.ok) { delete task.assignees; r = await send(task); }
  if (d.newsletter && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email || '')) {
    try { await addToBrevo(env, String(d.email).trim().toLowerCase(), 'diagnostico'); } catch (e) { /* não trava o lead */ }
  }
  try {
    if (d.mkt) await sendMetaEvent(env, request, { name: 'Lead', eventId: cut(d.eventId, 64), url: d.origem, email: d.email, phone: d.whatsapp, firstName: d.nome });
  } catch (e) { /* a Meta fora do ar não trava o lead */ }
  if (!r.ok) return new Response('erro no clickup: ' + r.status, { status: 502 });
  return new Response('ok');
}
