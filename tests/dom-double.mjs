// A deliberately small DOM double for offline handler checks. It does not test
// browser layout, native validation UI, accessibility trees, or focus behaviour.
const decode = s => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, x) => ({amp:'&',lt:'<',gt:'>',quot:'"','#39':"'"})[x]);
const voidTags = new Set(['input','link','meta','br','hr','img']);
export class Element {
  constructor(tag = 'div', attrs = {}) { this.tag = tag; this.attrs = attrs; this.children = []; this.dataset = Object.fromEntries(Object.entries(attrs).filter(([k])=>k.startsWith('data-')).map(([k,v])=>[k.slice(5),v])); this.invalid = ''; }
  get id() { return this.attrs.id; }
  get value() {
    if (this._value !== undefined) return this._value;
    if (this.tag === 'select') return this.options.find(o=>!o.disabled)?.value ?? '';
    return this.attrs.value ?? '';
  }
  set value(value) { this._value = String(value); }
  get options() { return this.querySelectorAll('option'); }
  get elements() {
    const result = {};
    for (const e of this.querySelectorAll('input').concat(this.querySelectorAll('select'))) {
      const name = e.attrs.name;
      if (!name) continue;
      if (e.attrs.type === 'radio') {
        if (!result[name]) {
          const radios = this.querySelectorAll(`[name="${name}"]`);
          result[name] = {get value() {return radios.find(r=>r.checked ?? ('checked' in r.attrs))?.value ?? '';}, set value(v) {radios.forEach(r=>r.checked = r.value === v);} };
        }
      } else result[name] = e;
    }
    return result;
  }
  get innerHTML() { return this.children.map(c=>typeof c === 'string' ? c.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;') : `<${c.tag}${Object.entries(c.attrs).map(([k,v])=>` ${k}="${v.replaceAll('&','&amp;').replaceAll('\"','&quot;')}"`).join('')}>${c.innerHTML}</${c.tag}>`).join(''); }
  set innerHTML(html) {
    this._html = html; this.children = [];
    const stack = [this];
    for (const token of html.matchAll(/<!--[\s\S]*?-->|<\/?([a-z][\w:-]*)\b([^>]*)>|([^<]+)/gi)) {
      if (token[3]) { stack.at(-1).children.push(decode(token[3])); continue; }
      if (!token[1]) continue;
      const tag = token[1].toLowerCase();
      if (token[0].startsWith('</')) { if (stack.at(-1).tag === tag) stack.pop(); continue; }
      const attrs = {};
      for (const a of token[2].matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)) attrs[a[1]] = decode(a[2] ?? a[3] ?? a[4] ?? '');
      const e = new Element(tag, attrs); e.parent = stack.at(-1); e.parent.children.push(e);
      if (!voidTags.has(tag) && !token[0].endsWith('/>')) stack.push(e);
    }
  }
  get textContent() { return this.children.map(c=>typeof c === 'string' ? c : c.textContent).join(''); }
  set textContent(text) { this.children = [String(text)]; }
  matches(selector) {
    if (selector.startsWith('#')) return this.id === selector.slice(1);
    if (selector.startsWith('.')) return (this.attrs.class ?? '').split(/\s+/).includes(selector.slice(1));
    const attr = selector.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);
    if (attr) return attr[1] in this.attrs && (attr[2] === undefined || this.attrs[attr[1]] === attr[2]);
    return this.tag === selector;
  }
  querySelectorAll(selector) { return this.children.flatMap(c=>typeof c === 'string' ? [] : [...(c.matches(selector) ? [c] : []), ...c.querySelectorAll(selector)]); }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
  closest(selector) { return this.matches(selector) ? this : this.parent?.closest(selector) ?? null; }
  addEventListener(name, fn) { this["on"+name] = fn; }
  setAttribute(key, value) { this.attrs[key] = String(value); }
  get classList() { return {add:()=>{}, remove:()=>{}}; }
  reset() { for (const e of [...this.querySelectorAll('input'),...this.querySelectorAll('select')]) {delete e._value; delete e.checked;} }
  setCustomValidity(message) { this.invalid = message; }
  reportValidity() {
    return [...this.querySelectorAll('input'),...this.querySelectorAll('select'),...(this.tag === 'input' ? [this] : [])].every(e=> {
      if (e.disabled || e.attrs.type === 'hidden') return true;
      if (e.invalid || ('required' in e.attrs && !e.value)) return false;
      if (e.attrs.type === 'number' && e.value) {
        const n = Number(e.value);
        if (!Number.isFinite(n) || n < Number(e.attrs.min ?? '-Infinity') || n > Number(e.attrs.max ?? 'Infinity')) return false;
        const step = Number(e.attrs.step ?? 1), ratio = (n - Number(e.attrs.min ?? 0)) / step;
        if (Math.abs(ratio - Math.round(ratio)) > 1e-6) return false;
      }
      return true;
    });
  }
  showModal() { this.open = true; }
  close() { this.open = false; }
  focus() { this.focused = true; }
}
export const event = target => ({target,preventDefault(){this.defaultPrevented = true;}});
export function click(element) {
  if (!element) throw new Error('Click target missing');
  for (let e = element; e; e = e.parent) if (e.onclick) return e.onclick(event(element));
}
export function install() {
  const doc = new Element('document');
  doc.innerHTML = '<a class="skip-link" href="#main-content">Skip</a><div id="app"></div><div id="toast"></div>';
  doc.getElementById = id => doc.querySelector('#'+id);
  globalThis.document = doc;
  const events = new Map();
  globalThis.window = {addEventListener:(name,fn)=>{const list = events.get(name) ?? []; list.push(fn); events.set(name,list);},emit:(name,e={})=>events.get(name)?.forEach(fn=>fn(e)),scrollTo:()=>{}};
  globalThis.location = {hash:'#/'};
  globalThis.history = {replaceState:(_state,_title,hash)=>{location.hash = hash;}};
  const data = new Map();
  globalThis.localStorage = {getItem:key=>data.get(key) ?? null,setItem:(key,v)=>data.set(key,v)};
  globalThis.confirm = ()=>true;
  globalThis.FormData = class {constructor(form) {this.fields = form.elements;} get(name) {return this.fields[name]?.value ?? null;}};
  return {doc,data};
}
