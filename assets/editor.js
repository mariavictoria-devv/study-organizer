// Caixa de texto com negrito, itálico e sublinhado (e listas).
// Todo texto formatado passa por "limpar" antes de aparecer na tela,
// pra ninguém conseguir colocar código no texto da outra.

const PERMITIDAS = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'BR', 'P', 'DIV', 'UL', 'OL', 'LI', 'H3', 'H4', 'BLOCKQUOTE', 'SPAN']);
const TROCA = { H1: 'H3', H2: 'H3', H5: 'H4', H6: 'H4' };

export function limpar(html) {
  const doc = new DOMParser().parseFromString(`<div>${html || ''}</div>`, 'text/html');
  const saida = document.createElement('div');
  const copiar = (de, para) => {
    for (const n of de.childNodes) {
      if (n.nodeType === 3) { para.appendChild(document.createTextNode(n.nodeValue)); continue; }
      if (n.nodeType !== 1) continue;
      const tag = TROCA[n.tagName] || n.tagName;
      if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'TEMPLATE', 'HEAD', 'META', 'LINK'].includes(tag)) continue;
      if (PERMITIDAS.has(tag)) {
        let el = document.createElement(tag);
        // estilos colados do Word/Google Docs: guarda só negrito/itálico/sublinhado
        const st = n.getAttribute && (n.getAttribute('style') || '');
        if (tag === 'SPAN') {
          const b = /font-weight:\s*(bold|[6-9]00)/i.test(st), i = /font-style:\s*italic/i.test(st), u = /text-decoration[^;]*underline/i.test(st);
          if (!b && !i && !u) { copiar(n, para); continue; }
          let topo = null, fundo = null;
          for (const [ok, t] of [[b, 'B'], [i, 'I'], [u, 'U']]) if (ok) { const x = document.createElement(t); if (fundo) fundo.appendChild(x); else topo = x; fundo = x; }
          para.appendChild(topo); copiar(n, fundo); continue;
        }
        para.appendChild(el); copiar(n, el);
      } else copiar(n, para);
    }
  };
  copiar(doc.body.firstChild, saida);
  return saida.innerHTML.replace(/(<br>\s*){3,}/g, '<br><br>');
}

export const textoPuro = html => {
  const d = document.createElement('div');
  d.innerHTML = limpar(html).replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|h3|h4|blockquote)>/gi, '\n');
  d.querySelectorAll('li').forEach(li => li.prepend('• '));
  return d.textContent.replace(/\n{3,}/g, '\n\n').trim();
};
export const vazioHtml = html => !textoPuro(html);

// texto simples (do Claude, por exemplo) -> html: **negrito**, *itálico*, # títulos e listas
export function deMarkdown(txt) {
  const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const inl = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/__(.+?)__/g, '<u>$1</u>').replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>');
  const out = []; let lista = null;
  for (const linha of String(txt).replace(/\r/g, '').split('\n')) {
    const l = linha.trim();
    const li = l.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/);
    if (li) { const t = /^\d/.test(l) ? 'ol' : 'ul'; if (lista !== t) { if (lista) out.push(`</${lista}>`); out.push(`<${t}>`); lista = t; } out.push(`<li>${inl(li[1])}</li>`); continue; }
    if (lista) { out.push(`</${lista}>`); lista = null; }
    const h = l.match(/^(#{1,6})\s+(.*)$/);
    if (h) out.push(`<${h[1].length <= 2 ? 'h3' : 'h4'}>${inl(h[2])}</${h[1].length <= 2 ? 'h3' : 'h4'}>`);
    else if (!l) out.push('<br>');
    else out.push(`<div>${inl(l)}</div>`);
  }
  if (lista) out.push(`</${lista}>`);
  return out.join('');
}
const pareceMarkdown = t => /\*\*[^*]+\*\*|^#{1,6}\s|^\s*[-*]\s+\S/m.test(t);

const BOTOES = [
  ['bold', '<b>N</b>', 'negrito (Ctrl+B)'],
  ['italic', '<i>I</i>', 'itálico (Ctrl+I)'],
  ['underline', '<u>S</u>', 'sublinhado (Ctrl+U)'],
  ['sep'],
  ['insertUnorderedList', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r=".6" fill="currentColor"/><circle cx="4.5" cy="12" r=".6" fill="currentColor"/><circle cx="4.5" cy="18" r=".6" fill="currentColor"/></svg>', 'lista'],
  ['formatBlock:h4', '<span style="font-weight:700;font-size:12px">T</span>', 'título'],
  ['removeFormat', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 5h12M12 5l-3 14M4 20 20 4"/></svg>', 'tirar formatação'],
];

// html de uma caixa de texto com a barrinha
export function editor(id, html = '', { ph = 'escreva aqui…', alto = false } = {}) {
  return `<div class="rt${alto ? ' alto' : ''}"><div class="rt-bar">${BOTOES.map(([c, ic, t]) => c === 'sep' ? '<i class="rt-sep"></i>' : `<button type="button" data-rt="${c}" title="${t}" aria-label="${t}">${ic}</button>`).join('')}</div>
  <div class="rt-area" contenteditable="true" id="${id}" data-ph="${ph}">${limpar(html)}</div></div>`;
}
export const valorEditor = id => { const el = document.getElementById(id); return el ? limpar(el.innerHTML) : ''; };

// liga a barrinha (uma vez só, pra página inteira)
let ligado = false;
export function ligarEditores() {
  if (ligado) return; ligado = true;
  document.addEventListener('mousedown', e => {
    const b = e.target.closest('[data-rt]'); if (!b) return;
    e.preventDefault();
    const area = b.closest('.rt').querySelector('.rt-area');
    if (document.activeElement !== area) area.focus();
    const [cmd, arg] = b.dataset.rt.split(':');
    if (cmd === 'formatBlock') {
      const atual = low(document.queryCommandValue('formatBlock'));
      document.execCommand('formatBlock', false, atual === arg ? 'div' : arg);
    } else document.execCommand(cmd, false, null);
    marcar(area.closest('.rt'));
  });
  document.addEventListener('keyup', e => { const r = e.target.closest?.('.rt'); if (r) marcar(r); });
  document.addEventListener('mouseup', e => { const r = e.target.closest?.('.rt'); if (r) marcar(r); });
  document.addEventListener('paste', e => {
    const area = e.target.closest?.('.rt-area'); if (!area) return;
    e.preventDefault();
    const cd = e.clipboardData, h = cd.getData('text/html'), t = cd.getData('text/plain');
    const html = h ? limpar(h) : pareceMarkdown(t) ? deMarkdown(t) : t.split('\n').map(l => l.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))).join('<br>');
    document.execCommand('insertHTML', false, html);
  });
}
const low = s => String(s || '').toLowerCase();
function marcar(rt) {
  rt.querySelectorAll('[data-rt]').forEach(b => {
    const c = b.dataset.rt.split(':')[0];
    if (['bold', 'italic', 'underline', 'insertUnorderedList'].includes(c)) { let on = false; try { on = document.queryCommandState(c); } catch (x) {} b.classList.toggle('on', on); }
  });
}
