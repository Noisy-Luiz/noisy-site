// Lê um arquivo .dc.html e devolve { helmet, tree, script }
import { parseDocument } from 'htmlparser2';
import render from 'dom-serializer';

const KEEP_WS_INSIDE = new Set(['pre', 'textarea']);
const DROP_WS_INSIDE = new Set(['table', 'thead', 'tbody', 'tfoot', 'tr', 'select', 'colgroup', 'svg', 'g', 'defs']);

function isReviewBar(el) {
  // barra de revisão do protótipo: div sticky com rótulo "... VER:" / "VER COMO:"
  if (el.name !== 'div') return false;
  const st = (el.attribs && el.attribs.style) || '';
  if (!/position:\s*sticky/.test(st) || !/rgba\(17,\s*17,\s*17,\s*0\.94\)/.test(st)) return false;
  const txt = textOf(el);
  return /VER( COMO)?:/.test(txt);
}
function textOf(n) {
  if (n.type === 'text') return n.data;
  return (n.children || []).map(textOf).join('');
}

const lastSeo = [];
function toTree(node, parentName) {
  if (node.type === 'text') {
    const t = node.data;
    if (!t.trim()) {
      if (DROP_WS_INSIDE.has(parentName)) return null;
      return KEEP_WS_INSIDE.has(parentName) ? t : ' ';
    }
    return t;
  }
  if (node.type === 'comment' || node.type === 'directive') return null;
  if (node.type === 'tag' || node.type === 'script' || node.type === 'style') {
    if (isReviewBar(node)) return null;
    if (node.name === 'div' && /^\s*\[COMO APARECE NO GOOGLE\]/.test(textOf(node)) && textOf(node).length < 700) { lastSeo.push(node); return null; }
    const kids = [];
    for (const c of node.children || []) {
      const k = toTree(c, node.name);
      if (k !== null) kids.push(k);
    }
    return [node.name, { ...node.attribs }, kids];
  }
  return null;
}

function find(node, pred) {
  if (pred(node)) return node;
  for (const c of node.children || []) {
    const r = find(c, pred);
    if (r) return r;
  }
  return null;
}

export function parseDC(src) {
  const doc = parseDocument(src, { lowerCaseAttributeNames: false, lowerCaseTags: false, recognizeSelfClosing: true, decodeEntities: true });
  const xdc = find(doc, (n) => n.name === 'x-dc');
  const scriptEl = find(doc, (n) => n.name === 'script' && n.attribs && n.attribs.type === 'text/x-dc');
  const title = find(doc, (n) => n.name === 'title');
  let helmet = '';
  const body = [];
  for (const c of xdc.children) {
    if (c.name === 'helmet') helmet = render(c.children, { decodeEntities: false, encodeEntities: false });
    else {
      const k = toTree(c, 'x-dc');
      if (k !== null) body.push(k);
    }
  }
  // remove espaços nas pontas
  while (body.length && body[0] === ' ') body.shift();
  while (body.length && body[body.length - 1] === ' ') body.pop();
  const script = scriptEl ? textOf(scriptEl) : 'class Component extends DCLogic { renderVals() { return {}; } }';
  // prévia do Google (só para revisão no canvas): sai da página e vira o title/description reais
  let seo = null;
  const box = lastSeo.splice(0).pop();
  if (box) {
    const ps = [];
    (function walk(n) { if (n.name === 'p') ps.push(textOf(n).trim()); (n.children || []).forEach(walk); })(box);
    if (ps.length >= 3 && !/\{\{/.test(ps[1] + ps[2])) seo = { title: ps[1], desc: ps[2] };
  }
  return { helmet, tree: body, script, title: title ? textOf(title) : '', seo };
}
