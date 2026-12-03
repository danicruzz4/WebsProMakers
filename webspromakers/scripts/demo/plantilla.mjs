// Motor de plantillas mínimo para el generador de propuestas.
//   {{ruta}}            texto escapado (un objeto de idiomas da el texto del idioma principal)
//   {{{ruta}}}          sin escapar
//   {{#if ruta}}…{{else}}…{{/if}}   {{#each ruta}}…{{/each}}  (dentro: {{.}}, {{@i}}, {{@n}} = i+1)
//   {{> parcial}}       incluye otra plantilla
//   {{tr ruta}}         <span data-i18n="clave">texto</span>, con todas sus traducciones registradas
//   {{trh ruta}}        igual pero admite HTML (<em>) → data-i18n-html
//   {{k ruta}}          solo la clave (para data-i18n-alt="…", data-i18n-content="…")
//   {{ui "clave"}} / {{uik "clave"}}   textos fijos de la interfaz (plantillas/_comun/ui.json + nicho.json)
// Cualquier ruta que no exista es un error: así no se cuela un hueco vacío en la propuesta.

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

export const esIdiomas = (v) => !!v && typeof v === "object" && !Array.isArray(v) && "en" in v;

function parse(src) {
  const re = /\{\{\{\s*([^}]+?)\s*\}\}\}|\{\{\s*([^}]+?)\s*\}\}/g;
  const root = { kids: [] }, stack = [root];
  let last = 0, m;
  const top = () => stack[stack.length - 1];
  const push = (n) => (top().inElse ? top().els : top().kids).push(n);
  while ((m = re.exec(src))) {
    if (m.index > last) push({ t: "txt", v: src.slice(last, m.index) });
    last = re.lastIndex;
    if (m[1] !== undefined) { push({ t: "raw", v: m[1] }); continue; }
    const tag = m[2];
    if (tag.startsWith("#if ") || tag.startsWith("#each ")) {
      const n = { t: tag.slice(1, tag.indexOf(" ")), v: tag.slice(tag.indexOf(" ") + 1).trim(), kids: [], els: [] };
      push(n); stack.push(n);
    } else if (tag === "else") top().inElse = true;
    else if (tag === "/if" || tag === "/each") {
      const n = stack.pop();
      if (!n || n.t !== tag.slice(1)) throw new Error(`plantilla: {{${tag}}} sin abrir`);
    } else if (tag.startsWith(">")) push({ t: "part", v: tag.slice(1).trim() });
    else push({ t: "var", v: tag });
  }
  if (stack.length > 1) throw new Error(`plantilla: falta cerrar {{#${top().t} ${top().v}}}`);
  if (last < src.length) push({ t: "txt", v: src.slice(last) });
  return root.kids;
}

export function crearMotor({ parciales = {}, ui = {}, idiomas, principal }) {
  const claves = new Map(); // json -> clave
  const dict = {}; // dict[idioma][clave]
  for (const l of idiomas) dict[l] = {};
  let n = 0;

  function registrar(obj, prefijo = "p") {
    const id = JSON.stringify(obj);
    if (claves.has(id)) return claves.get(id);
    const k = `${prefijo}.${++n}`;
    claves.set(id, k);
    for (const l of idiomas) dict[l][k] = obj[l];
    return k;
  }
  function uiClave(nombre) {
    const obj = ui[nombre];
    if (!obj) throw new Error(`texto de interfaz "${nombre}" no definido en ui.json / nicho.json`);
    for (const l of idiomas) if (!obj[l]) throw new Error(`texto de interfaz "${nombre}" sin traducción "${l}"`);
    const k = `ui.${nombre}`;
    for (const l of idiomas) dict[l][k] = obj[l];
    return k;
  }

  // Dentro de un {{#each}} solo se ve el elemento actual; "$.ruta" lee desde la raíz de datos.
  function buscar(ruta, scopes) {
    const s = scopes[0];
    if (ruta === ".") return s && "." in s ? s["."] : s;
    if (ruta === "@i") return s.__i;
    if (ruta === "@n") return s.__i + 1;
    if (ruta.startsWith("\"")) return ruta.slice(1, -1);
    let base = s;
    if (ruta.startsWith("$.")) { base = scopes[scopes.length - 1]; ruta = ruta.slice(2); }
    return ruta.split(".").reduce((o, p) => (o == null || typeof o !== "object" ? undefined : o[p]), base);
  }
  const verdad = (v) => (Array.isArray(v) ? v.length > 0 : v != null && v !== false && v !== "");
  const plano = (v) => (esIdiomas(v) ? v[principal] : v);

  function valor(expr, scopes, ruta) {
    const v = buscar(expr, scopes);
    if (v === undefined) throw new Error(`plantilla: no existe "${expr}"${ruta ? " (" + ruta + ")" : ""}`);
    return v;
  }

  function helper(expr, scopes) {
    const sp = expr.indexOf(" ");
    const h = sp > 0 ? expr.slice(0, sp) : "";
    const arg = sp > 0 ? expr.slice(sp + 1).trim() : "";
    if (h === "ui") return `<span data-i18n="${uiClave(arg.slice(1, -1))}">${esc(ui[arg.slice(1, -1)][principal])}</span>`;
    if (h === "uik") return uiClave(arg.slice(1, -1));
    if (h === "uit") { uiClave(arg.slice(1, -1)); return esc(ui[arg.slice(1, -1)][principal]); }
    if (h === "tr" || h === "trh" || h === "k") {
      const v = valor(arg, scopes);
      if (!esIdiomas(v)) return h === "k" ? "" : esc(v);
      const k = registrar(v);
      if (h === "k") return k;
      return h === "tr" ? `<span data-i18n="${k}">${esc(v[principal])}</span>` : `<span data-i18n-html="${k}">${v[principal]}</span>`;
    }
    return null;
  }

  function run(nodes, scopes) {
    let out = "";
    for (const nd of nodes) {
      if (nd.t === "txt") out += nd.v;
      else if (nd.t === "raw") out += String(plano(valor(nd.v, scopes)));
      else if (nd.t === "var") { const h = helper(nd.v, scopes); out += h != null ? h : esc(plano(valor(nd.v, scopes))); }
      else if (nd.t === "part") {
        if (!(nd.v in parciales)) throw new Error(`plantilla: falta el parcial "${nd.v}"`);
        out += run(parse(parciales[nd.v]), scopes);
      } else if (nd.t === "if") out += run(verdad(buscar(nd.v, scopes)) ? nd.kids : nd.els, scopes);
      else if (nd.t === "each") {
        const lista = buscar(nd.v, scopes);
        if (!verdad(lista)) { out += run(nd.els, scopes); continue; }
        lista.forEach((it, i) => {
          const scope = it && typeof it === "object" && !Array.isArray(it) && !esIdiomas(it) ? { ...it, __i: i } : { ".": it, __i: i };
          out += run(nd.kids, [scope, ...scopes]);
        });
      }
    }
    return out;
  }

  return {
    render: (src, ctx) => run(parse(src), [ctx]),
    registrar,
    uiClave,
    dict
  };
}
