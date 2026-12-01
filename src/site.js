// Mapa de páginas, URLs e rotas por estado. Usado no build e no navegador.
export const CASE_SLUGS = {
  Case: 'ambgeo', CaseAerocaso: 'aerocaso', CaseAilton: 'ailton', CaseAllge: 'allge', CaseBiglou: 'big-lou',
  CaseBjazz: 'bjazz', CaseCapital: 'capital-relacional', CaseCeac: 'ceac', CaseCodimuc: 'codimuc', CaseCoyote: 'coyote',
  CaseDrenagem: 'instituto-de-drenagem', CaseEros: 'eros', CaseEvo: 'evo', CaseEvoFBE: 'evo-fitness-brasil',
  CaseJoao: 'joao-cruz', CaseLunes: 'lunes', CaseMatsuyama: 'matsuyama', CaseMichel: 'michel-santos',
  CasePonte: 'ponte', CasePowerStart: 'power-start', CaseVertri: 'vertri'
};

export const SERVICOS = { branding: '', identidade: 'identidade-visual', logo: 'criacao-de-logo', rebranding: 'rebranding' };
export const SEGMENTOS = ['igrejas', 'artistas', 'consultorias', 'logistica', 'academias', 'tecnologia'];
export const BLOG_SPECIAL = { preco: 'quanto-custa-identidade-visual', article: 'logo-identidade-visual-branding', ceac: 'branding-logistica-ceac' };

export const PAGE_URL = {
  Home: '/', Cases: '/cases/', Metodo: '/metodo/', Sobre: '/sobre/', Fundador: '/fundador/',
  Diagnostico: '/diagnostico/', Campanha: '/diagnostico-gratuito/', Blog: '/blog/', Servicos: '/servicos/',
  Segmentos: '/segmentos/', Legal: '/politica-de-privacidade/'
};
for (const k in CASE_SLUGS) PAGE_URL[k] = '/cases/' + CASE_SLUGS[k] + '/';

const HASH_URL = {
  'Blog#quanto-custa': '/blog/' + BLOG_SPECIAL.preco + '/',
  'Blog#logo-identidade-branding': '/blog/' + BLOG_SPECIAL.article + '/',
  'Blog#branding-logistica': '/blog/' + BLOG_SPECIAL.ceac + '/'
};

export function mapHref(href) {
  const m = /^\/?([A-Za-z]+)\.dc\.html(#.*)?$/.exec(href);
  if (!m) return href;
  const name = m[1], hash = m[2] || '';
  if (HASH_URL[name + hash]) return HASH_URL[name + hash];
  const base = PAGE_URL[name];
  if (!base) return '/';
  return base + hash;
}

const VIDEOS = new Set(['53e24cedb56d2e3bb1fd6f66a79df1f6']);

export function mapStr(s) {
  if (s.indexOf('/_blob/') < 0) return s;
  return s.replace(/\/_blob\/([0-9a-f]{32})/g, (_, id) => '/img/' + id + (VIDEOS.has(id) ? '.mp4' : '.webp'));
}

export const routes = {
  Blog: (st) => {
    const v = st.view || 'index';
    if (v === 'index') return '/blog/';
    if (v === 'post') return '/blog/' + st.post + '/';
    return BLOG_SPECIAL[v] ? '/blog/' + BLOG_SPECIAL[v] + '/' : null;
  },
  Servicos: (st) => '/servicos/' + (SERVICOS[st.cur || 'branding'] ? SERVICOS[st.cur || 'branding'] + '/' : ''),
  Segmentos: (st) => '/segmentos/' + (st.cur && st.cur !== 'igrejas' ? st.cur + '/' : ''),
  Legal: (st) => (st.v === 'nl' ? '/newsletter/' : '/politica-de-privacidade/')
};
