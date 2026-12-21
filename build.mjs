// Gera o site estático da Noisy a partir dos arquivos .dc.html do protótipo.
import fs from 'node:fs';
import path from 'node:path';
import postcss from 'postcss';
import prefixer from 'postcss-prefix-selector';
import * as esbuild from 'esbuild';
import { parseDC } from './src/parse.mjs';
import { PAGE_URL, CASE_SLUGS, SERVICOS, SEGMENTOS, BLOG_SPECIAL } from './src/site.js';

const SRC = process.env.DC_SRC || 'prototipo';
const OUT = path.resolve('dist');
const GEN = path.resolve('gen');
const SITE = 'https://www.noisystudio.com.br';
const PIXEL_ID = process.env.META_PIXEL_ID || '1092529532199880';

fs.rmSync(GEN, { recursive: true, force: true });
fs.mkdirSync(path.join(GEN, 'c'), { recursive: true });
fs.mkdirSync(OUT, { recursive: true });
for (const d of fs.readdirSync(OUT)) if (d !== 'img') fs.rmSync(path.join(OUT, d), { recursive: true, force: true });

// ---------- descrições (SEO) ----------
const DESC = {
  Home: 'Estúdio de branding e identidade visual. A Noisy cria marcas que fazem barulho para empresas, artistas, igrejas e consultorias. Comece pelo diagnóstico de marca gratuito.',
  Cases: 'Projetos de branding, identidade visual e criação de logo feitos pela Noisy Design Studio para empresas, artistas, igrejas e marcas de tecnologia.',
  Metodo: 'Método Reverb: como a Noisy conduz um projeto de branding, do diagnóstico à entrega do manual de marca.',
  Sobre: 'Conheça a Noisy Design Studio, estúdio de branding e identidade visual fundado por Luiz Feitosa.',
  Fundador: 'Luiz Feitosa, designer e fundador da Noisy Design Studio: trajetória, projetos e jeito de trabalhar.',
  Diagnostico: 'Diagnóstico de marca gratuito: 30 minutos online com a Noisy para entender o que a sua marca precisa antes de investir.',
  Campanha: 'Sua marca está custando clientes? Faça o diagnóstico de marca gratuito com a Noisy Design Studio.',
  Blog: 'Barulho, o blog da Noisy: guias de branding e identidade visual, bastidores de projetos e o que está mudando no mercado.',
  Legal: 'Política de privacidade da Noisy Design Studio: quais dados coletamos, por quê e como você pode pedir a exclusão.',
  LegalNl: 'Assine a newsletter da Noisy: uma carta curta por semana sobre branding, identidade visual e bastidores de projetos.'
};
const SERV_META = {
  branding: ['Branding para empresas | Noisy Design Studio', 'Projeto de branding completo: posicionamento, mensagem e identidade visual para a sua marca ser lembrada e escolhida.'],
  identidade: ['Identidade visual para empresas | Noisy Design Studio', 'Criação de identidade visual: logo, cores, tipografia, grafismos e manual de marca, pensados para o seu negócio.'],
  logo: ['Criação de logo profissional | Noisy Design Studio', 'Criação de logo profissional com conceito, variações e arquivos prontos para usar em todos os lugares.'],
  rebranding: ['Rebranding de empresa | Noisy Design Studio', 'Rebranding para empresas que mudaram e a marca ficou parada: diagnóstico, estratégia e nova identidade visual.']
};
const SEG_META = {
  igrejas: 'Identidade visual e branding para igrejas e ministérios.',
  artistas: 'Identidade visual para artistas, EPs, álbuns e turnês.',
  consultorias: 'Branding e identidade visual para consultorias e serviços profissionais.',
  logistica: 'Branding e identidade visual para empresas de logística e transporte.',
  academias: 'Branding e identidade visual para academias e marcas fitness.',
  tecnologia: 'Branding e identidade visual para empresas de tecnologia.'
};
const SEG_LABEL = { igrejas: 'Igrejas', artistas: 'Artistas', consultorias: 'Consultorias', logistica: 'Logística', academias: 'Academias', tecnologia: 'Tecnologia' };

// ---------- componentes ----------
const parsed = {};
function load(name) {
  if (parsed[name]) return parsed[name];
  const src = fs.readFileSync(path.join(SRC, name + '.dc.html'), 'utf8');
  const p = parseDC(src);
  p.name = name;
  p.deps = new Set();
  (function walk(n) { if (typeof n === 'string') return; if (n[0] === 'dc-import') p.deps.add(n[1].name); n[2].forEach(walk); })(['root', {}, p.tree]);
  parsed[name] = p;
  for (const d of p.deps) load(d);
  const mod = `export default { tree: ${JSON.stringify(p.tree)}, make: function (DCLogic) {\n${p.script}\n;return Component; } };\n`;
  fs.writeFileSync(path.join(GEN, 'c', name + '.js'), mod);
  return p;
}
function allDeps(name, acc = new Set()) { if (acc.has(name)) return acc; acc.add(name); for (const d of load(name).deps) allDeps(d, acc); return acc; }

// ---------- CSS ----------
const cssCache = {};
async function cssFor(name) {
  if (cssCache[name]) return cssCache[name];
  const p = load(name);
  const links = [...p.helmet.matchAll(/<link[^>]*>/g)].map((m) => m[0]);
  const styles = [...p.helmet.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
  const res = await postcss([prefixer({
    prefix: `[data-dc="${name}"]`,
    transform(prefix, selector, prefixed) {
      if (/^(html|body|:root)\b/.test(selector)) return selector;
      if (/^\*/.test(selector)) return `${prefix} ${selector}`;
      return prefixed;
    }
  })]).process(styles, { from: undefined });
  cssCache[name] = { links, css: res.css };
  return cssCache[name];
}

// ---------- rotas ----------
const blogSrc = fs.readFileSync(path.join(SRC, 'Blog.dc.html'), 'utf8');
const POSTS = JSON.parse(/var POSTS = (\{[\s\S]*?\});\n/.exec(blogSrc)[1]);
const SPECIAL_META = {
  preco: ['Quanto custa uma identidade visual? O que define o preço', 'Os sete fatores que definem o preço de uma identidade visual e como comparar propostas de freelancer, estúdio e agência.', 'a561f272b1f44a349f02dedc92e60d69'],
  article: ['Logo, identidade visual e branding: qual a diferença', 'Três palavras usadas como sinônimos. Entenda a diferença entre logo, identidade visual e branding e do que a sua empresa precisa.', '73ac997a440089544dfd408136707c0c'],
  ceac: ['Logística também é marca: o que aprendemos no rebranding da CEAC', 'Como o rebranding da CEAC Logística mostra que marca pesa na escolha de transportadora, mesmo no B2B.', '206c9cfb0f08f3a546c594d1d0cf1fd4']
};

const pages = [];
const add = (name, url, title, desc, extra = {}) => pages.push({ name, url, title, desc, ...extra });
add('Home', '/', 'Noisy Design Studio | Branding e identidade visual', DESC.Home);
add('Cases', '/cases/', 'Cases de branding e identidade visual | Noisy', DESC.Cases);
add('Metodo', '/metodo/', 'Método Reverb: como funciona um projeto de branding | Noisy', DESC.Metodo);
add('Sobre', '/sobre/', 'Sobre a Noisy Design Studio', DESC.Sobre);
add('Fundador', '/fundador/', 'Luiz Feitosa, fundador da Noisy Design Studio', DESC.Fundador);
add('Diagnostico', '/diagnostico/', 'Diagnóstico de marca gratuito | Noisy', DESC.Diagnostico);
add('Campanha', '/diagnostico-gratuito/', 'Diagnóstico de marca gratuito | Noisy', DESC.Campanha, { noindex: true });
add('Legal', '/politica-de-privacidade/', 'Política de privacidade | Noisy', DESC.Legal, { init: { v: 'priv' } });
add('Legal', '/newsletter/', 'Newsletter da Noisy', DESC.LegalNl, { init: { v: 'nl' } });
for (const k in SERVICOS) add('Servicos', '/servicos/' + (SERVICOS[k] ? SERVICOS[k] + '/' : ''), SERV_META[k][0], SERV_META[k][1], { init: { cur: k } });
for (const k of SEGMENTOS) add('Segmentos', '/segmentos/' + (k === 'igrejas' ? '' : k + '/'), `Branding para ${SEG_LABEL[k].toLowerCase()} | Noisy Design Studio`, SEG_META[k] + ' Conheça os projetos da Noisy e faça o diagnóstico gratuito.', { init: { cur: k } });
for (const name in CASE_SLUGS) {
  const t = load(name).title.replace(/ — .*$/, '');
  add(name, PAGE_URL[name], `${t}: case de branding | Noisy Design Studio`, `Como a Noisy Design Studio criou a marca e a identidade visual de ${t}: desafio, decisões e aplicações.`, { init: name === 'Case' ? { view: 'public' } : null });
}
add('Blog', '/blog/', 'Barulho: blog de branding e identidade visual | Noisy', DESC.Blog, { init: { view: 'index' } });
for (const v in BLOG_SPECIAL) add('Blog', '/blog/' + BLOG_SPECIAL[v] + '/', SPECIAL_META[v][0] + ' | Noisy', SPECIAL_META[v][1], { init: { view: v }, article: true, img: SPECIAL_META[v][2] });
for (const id in POSTS) add('Blog', '/blog/' + id + '/', POSTS[id].title + ' | Noisy', POSTS[id].dek, { init: { view: 'post', post: id }, article: true, img: POSTS[id].img });

// ---------- JS ----------
const entries = {};
for (const pname of new Set(pages.map((p) => p.name))) {
  const deps = [...allDeps(pname)];
  const code = `import { boot } from '../src/client.js';\n${deps.map((d) => `import ${d} from './c/${d}.js';`).join('\n')}\nboot({ ${deps.join(', ')} });\n`;
  fs.writeFileSync(path.join(GEN, `entry-${pname}.js`), code);
  entries[pname] = path.join(GEN, `entry-${pname}.js`);
}
const result = await esbuild.build({
  entryPoints: entries, bundle: true, splitting: true, format: 'esm', minify: true, outdir: path.join(OUT, 'js'),
  entryNames: '[name]-[hash]', chunkNames: 'c-[hash]', metafile: true, define: { 'process.env.NODE_ENV': '"production"' }, target: 'es2019', logLevel: 'warning'
});
const entryFile = {};
for (const [f, m] of Object.entries(result.metafile.outputs)) if (m.entryPoint) entryFile[path.basename(m.entryPoint, '.js').replace('entry-', '')] = '/' + path.relative(OUT, f);

// ---------- SSR ----------
const React = (await import('react')).default;
const { renderToString } = await import('react-dom/server');
const { createRuntime } = await import('./src/runtime.js');
const site = await import('./src/site.js');
const comps = {};
for (const n in parsed) comps[n] = (await import(path.join(GEN, 'c', n + '.js'))).default;
const rt = createRuntime({ components: comps, mapHref: site.mapHref, mapStr: site.mapStr, routes: site.routes });

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pixel = PIXEL_ID ? `<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');try{if(localStorage.getItem('nz_consent')!=='granted')fbq('consent','revoke')}catch(e){fbq('consent','revoke')}fbq('init','${PIXEL_ID}');fbq('track','PageView');</script>` : '';

// título e descrição escritos para o Google no protótipo têm prioridade
for (const pg of pages) { const sp = parsed[pg.name] && parsed[pg.name].seo; if (sp && !pg.article && pg.name !== 'Legal') { pg.title = sp.title; pg.desc = sp.desc; } }
const failures = [];
for (const pg of pages) {
  globalThis.location = { hash: '', pathname: pg.url, href: SITE + pg.url, search: '' };
  let html = '';
  try {
    html = renderToString(React.createElement(rt.getComponent(pg.name), { __init: pg.init || null }));
  } catch (e) {
    failures.push(pg.url + ': ' + e.message);
  }
  const deps = [...allDeps(pg.name)];
  const css = await Promise.all(deps.map(cssFor));
  const links = [...new Set(css.flatMap((c) => c.links))].filter((l) => !/preconnect/.test(l));
  const fontFamilies = new Set();
  for (const l of links) { const m = /family=([^"&]+(?:&amp;family=[^"&]+|&family=[^"&]+)*)/.exec(l); if (m) m[1].split(/&(?:amp;)?family=/).forEach((f) => fontFamilies.add(f)); }
  // junta as famílias numa só requisição
  const merged = {};
  for (const f of fontFamilies) { const [fam, w] = f.split(':'); merged[fam] = merged[fam] || new Set(); if (w) w.replace('wght@', '').split(';').forEach((x) => merged[fam].add(x)); }
  const fontHref = 'https://fonts.googleapis.com/css2?' + Object.entries(merged).map(([f, ws]) => 'family=' + f + (ws.size ? ':wght@' + [...ws].sort((a, b) => a - b).join(';') : '')).join('&') + '&display=swap';
  const canonical = SITE + pg.url;
  const ogImg = pg.img ? `${SITE}/img/${pg.img}.webp` : `${SITE}/og.jpg`;
  const ld = pg.article ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', headline: pg.title.replace(/ \| Noisy$/, ''), description: pg.desc, image: ogImg, author: { '@type': 'Person', name: 'Luiz Feitosa', url: SITE + '/fundador/' }, publisher: { '@type': 'Organization', name: 'Noisy Design Studio', url: SITE }, mainEntityOfPage: canonical, inLanguage: 'pt-BR' })}</script>`
    : pg.url === '/' ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'ProfessionalService', name: 'Noisy Design Studio', url: SITE, description: pg.desc, founder: { '@type': 'Person', name: 'Luiz Feitosa' }, areaServed: 'BR', knowsAbout: ['Branding', 'Identidade visual', 'Criação de logo', 'Rebranding'] })}</script>` : '';
  const doc = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(pg.title)}</title>
<meta name="description" content="${esc(pg.desc)}">
<link rel="canonical" href="${canonical}">
${pg.noindex ? '<meta name="robots" content="noindex">\n' : ''}<meta property="og:type" content="${pg.article ? 'article' : 'website'}">
<meta property="og:site_name" content="Noisy Design Studio">
<meta property="og:title" content="${esc(pg.title)}">
<meta property="og:description" content="${esc(pg.desc)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${ogImg}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#111111">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${fontHref}" rel="stylesheet">
<style>html{-webkit-text-size-adjust:100%}body{margin:0;background:#111111}#root{min-height:100vh}
${css.map((c) => c.css).join('\n')}</style>
${ld}${pixel}
</head>
<body>
<div id="root">${html}</div>
<script>window.__DC=${JSON.stringify({ name: pg.name, init: pg.init || null }).replace(/</g, '\\u003c')}</script>
<script type="module" src="${entryFile[pg.name]}"></script>
</body>
</html>
`;
  const file = path.join(OUT, pg.url, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, doc);
}

// ---------- extras ----------
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.filter((p) => !p.noindex).map((p) => `<url><loc>${SITE}${p.url}</loc><lastmod>2026-12-01</lastmod></url>`).join('\n')}\n</urlset>\n`);
for (const f of fs.readdirSync('public')) fs.copyFileSync(path.join('public', f), path.join(OUT, f));
// Cloudflare Pages: cabeçalhos e redirecionamentos
fs.writeFileSync(path.join(OUT, '_headers'), `/img/*\n  Cache-Control: public, max-age=31536000, immutable\n/js/*\n  Cache-Control: public, max-age=31536000, immutable\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n`);
const reds = JSON.parse(fs.existsSync('redirects.json') ? fs.readFileSync('redirects.json', 'utf8') : '[]');
fs.writeFileSync(path.join(OUT, '_redirects'), reds.map((r) => `${r.source} ${r.destination} ${r.permanent ? 301 : 302}`).join('\n') + '\n');
fs.writeFileSync(path.join(OUT, '404.html'), `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Página não encontrada | Noisy</title><meta name="robots" content="noindex"><link rel="icon" href="/favicon.svg"><link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@500&family=IBM+Plex+Mono:wght@500&display=swap" rel="stylesheet"><style>body{margin:0;min-height:100vh;display:flex;flex-direction:column;justify-content:center;padding:24px;box-sizing:border-box;background:#111111;color:#ECEAE5;font-family:'IBM Plex Mono',monospace}h1{margin:0 0 24px;font-family:'Inter Tight',sans-serif;font-weight:500;font-size:clamp(56px,12vw,180px);line-height:.92;letter-spacing:-.045em}a{color:#F5492B}</style></head><body><p>[ERRO 404]</p><h1>Aqui só tem silêncio.</h1><p>A página que você procurou não existe ou mudou de endereço. <a href="/">Voltar para o início</a> ou <a href="/cases/">ver os cases</a>.</p></body></html>`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
fs.writeFileSync(path.join(OUT, 'pages.json'), JSON.stringify(pages.map((p) => ({ url: p.url, name: p.name })), null, 1));
console.log('páginas:', pages.length, 'falhas SSR:', failures.length);
failures.forEach((f) => console.log('  ' + f));
