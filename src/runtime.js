// Runtime mínimo do formato .dc.html sobre React (servidor e navegador).
import React from 'react';

const h = React.createElement;
const HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
const WHOLE = /^\{\{\s*([^}]+?)\s*\}\}$/;

const ATTR_MAP = {
  class: 'className', for: 'htmlFor', tabindex: 'tabIndex', readonly: 'readOnly', maxlength: 'maxLength',
  minlength: 'minLength', autocomplete: 'autoComplete', autofocus: 'autoFocus', colspan: 'colSpan', rowspan: 'rowSpan',
  srcset: 'srcSet', crossorigin: 'crossOrigin', frameborder: 'frameBorder', allowfullscreen: 'allowFullScreen',
  enctype: 'encType', novalidate: 'noValidate', inputmode: 'inputMode', charset: 'charSet', 'accept-charset': 'acceptCharset',
  'http-equiv': 'httpEquiv', referrerpolicy: 'referrerPolicy', playsinline: 'playsInline', autoplay: 'autoPlay',
  'xlink:href': 'xlinkHref', 'xml:space': 'xmlSpace', datetime: 'dateTime', fetchpriority: 'fetchPriority'
};
const SKIP_ATTR = new Set(['hint-size', 'hint-placeholder-val', 'hint-placeholder-count']);

const BOOL = new Set(['autoplay', 'muted', 'loop', 'playsinline', 'controls', 'disabled', 'checked', 'readonly', 'required', 'multiple', 'hidden', 'open', 'selected', 'novalidate', 'async', 'defer', 'allowfullscreen', 'autofocus', 'reversed']);
function muteRef(el) { if (el) { el.muted = true; const p = el.play && el.play(); if (p && p.catch) p.catch(() => {}); } }

function camel(s) { return s.replace(/-([a-z])/g, (_, c) => c.toUpperCase()); }

function attrName(n) {
  if (ATTR_MAP[n]) return ATTR_MAP[n];
  if (n.startsWith('aria-') || n.startsWith('data-')) return n;
  if (n.includes('-')) return camel(n);
  return n;
}

export function parseStyle(s) {
  const out = {};
  if (!s) return out;
  let depth = 0, cur = '', parts = [], q = null;
  for (const ch of String(s)) {
    if (q) { cur += ch; if (ch === q) q = null; continue; }
    if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ';' && depth === 0) { parts.push(cur); cur = ''; continue; }
    cur += ch;
  }
  parts.push(cur);
  for (const p of parts) {
    const i = p.indexOf(':');
    if (i < 0) continue;
    const k = p.slice(0, i).trim();
    let v = p.slice(i + 1).trim();
    if (!k || !v) continue;
    v = v.replace(/\s*!important\s*$/, '');
    out[k.startsWith('--') ? k : camel(k.toLowerCase())] = v;
  }
  return out;
}

export function createRuntime(cfg) {
  // cfg: { components: {Name: {tree, make}}, mapHref(href), mapSrc(str), routes: {Name: fn(state)->url|null} }
  const { mapHref, mapStr } = cfg;

  function lookup(path, scopes) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    if (/^'.*'$|^".*"$/.test(path)) return path.slice(1, -1);
    const segs = path.split('.');
    for (let i = scopes.length - 1; i >= 0; i--) {
      const s = scopes[i];
      if (s && Object.prototype.hasOwnProperty.call(s, segs[0])) {
        let v = s[segs[0]];
        for (let j = 1; j < segs.length; j++) { if (v == null) return undefined; v = v[segs[j]]; }
        return v;
      }
    }
    return undefined;
  }

  function strVal(v) { return v == null || v === false ? '' : String(v); }

  function interp(str, scopes) {
    const m = str.match(WHOLE);
    if (m) return lookup(m[1], scopes);
    if (str.indexOf('{{') < 0) return str;
    return str.replace(HOLE, (_, p) => strVal(lookup(p, scopes)));
  }

  function fixStr(v) { return typeof v === 'string' ? mapStr(v) : v; }

  function buildProps(tag, attrs, scopes, key) {
    const props = {};
    if (key !== undefined) props.key = key;
    const hasChange = 'onChange' in attrs || 'onInput' in attrs;
    for (const k in attrs) {
      if (SKIP_ATTR.has(k)) continue;
      let v = interp(attrs[k], scopes);
      v = fixStr(v);
      if (k === 'style') { props.style = typeof v === 'string' ? parseStyle(v) : v; continue; }
      if (k === 'href' && typeof v === 'string') v = mapHref(v);
      let name = attrName(k);
      if ((tag === 'input' || tag === 'textarea' || tag === 'select') && !hasChange) {
        if (name === 'value') name = 'defaultValue';
        if (name === 'checked') name = 'defaultChecked';
      }
      if (/^on[A-Z]/.test(name) && typeof v !== 'function') continue;
      if (BOOL.has(k.toLowerCase()) && v === '') v = true;
      if (name === 'muted' && tag === 'video') { props.ref = muteRef; }
      if (v === undefined) continue;
      props[name] = v;
    }
    return props;
  }

  function renderNodes(nodes, scopes) {
    const out = [];
    for (const n of nodes) {
      const r = renderNode(n, scopes);
      if (Array.isArray(r)) out.push(...r); else if (r !== null && r !== undefined) out.push(r);
    }
    return out;
  }

  function renderNode(n, scopes, key) {
    if (typeof n === 'string') {
      if (n.indexOf('{{') < 0) return n;
      const m = n.trim().match(WHOLE);
      if (m && n.trim() === n) { const v = lookup(m[1], scopes); return strVal(fixStr(v)); }
      return n.replace(HOLE, (_, p) => strVal(fixStr(lookup(p, scopes))));
    }
    const [tag, attrs, kids] = n;
    if (tag === 'sc-if') {
      const v = interp(attrs.value || '', scopes);
      if (!v) return null;
      return h(React.Fragment, key !== undefined ? { key } : null, ...renderNodes(kids, scopes));
    }
    if (tag === 'sc-for') {
      const list = interp(attrs.list || '', scopes) || [];
      const as = attrs.as || 'item';
      return (Array.isArray(list) ? list : []).map((item, i) =>
        h(React.Fragment, { key: i }, ...renderNodes(kids, scopes.concat([{ [as]: item, $index: i }])))
      );
    }
    if (tag === 'dc-import') {
      const C = getComponent(attrs.name);
      const props = {};
      for (const k in attrs) {
        if (k === 'name' || SKIP_ATTR.has(k)) continue;
        props[camel(k)] = interp(attrs[k], scopes);
      }
      if (key !== undefined) props.key = key;
      return C ? h(C, props) : null;
    }
    const props = buildProps(tag, attrs, scopes, key);
    const children = renderNodes(kids, scopes);
    if (tag === 'textarea') return h(tag, props);
    return h(tag, props, ...children);
  }

  class DCLogic extends React.Component {
    constructor(props) { super(props); this.state = this.state || {}; }
    renderVals() { return {}; }
    render() {
      const vals = this.renderVals() || {};
      const C = this.constructor;
      return h('div', { 'data-dc': C.dcName, style: { display: 'contents' } }, ...renderNodes(C.dcTree, [this.props, vals]));
    }
  }

  const cache = {};
  function getComponent(name) {
    if (cache[name]) return cache[name];
    const def = cfg.components[name];
    if (!def) return null;
    const Base = def.make(DCLogic);
    const route = cfg.routes && cfg.routes[name];
    class Page extends Base {
      constructor(props) {
        super(props);
        if (props && props.__init) this.state = Object.assign({}, this.state, props.__init);
        if (route) {
          const orig = this.setState.bind(this);
          this.setState = (patch, cb) => {
            if (typeof patch === 'object' && patch && typeof window !== 'undefined') {
              const next = Object.assign({}, this.state, patch);
              const url = route(next, this.state);
              if (url && url !== window.location.pathname) { window.location.assign(url); return; }
            }
            return orig(patch, cb);
          };
        }
      }
    }
    Page.dcName = name;
    Page.dcTree = def.tree;
    cache[name] = Page;
    return Page;
  }

  return { getComponent, DCLogic };
}
