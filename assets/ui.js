// Peças de tela usadas por várias páginas.
import { esc, toast, msgErro, tamanho, low } from './comum.js';
import { ST, D, pega, cursoDe, meusCursos, minhasMaterias, enviarArquivo, removerArquivos, linkArquivo, primeiroNome, meu } from './dados.js';

export const ctx = { render: () => {}, ir: h => { location.hash = h; } };
// formulários de cada tipo de item e ações dos botões (data-a), preenchidos pelas páginas
export const FORMS = {};
export const ACOES = {};

const sv = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
export const IC = {
  inicio: sv('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
  notas: sv('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 14l2 2 4-4"/>'),
  materiais: sv('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5M8 7h8M8 11h6"/>'),
  horarios: sv('<rect x="3" y="4" width="18" height="17" rx="2.5"/><path d="M3 9h18M8 2.5v3M16 2.5v3M7.5 13h3M13.5 13h3M7.5 17h3"/>'),
  cronograma: sv('<rect x="2.5" y="5" width="19" height="15" rx="2.5"/><path d="M8 5v15M14 5v15M2.5 10h19"/>'),
  presencas: sv('<circle cx="9" cy="8" r="4"/><path d="M2 21c0-3.9 3.1-7 7-7s7 3.1 7 7M16 11l2 2 4-4"/>'),
  calendario: sv('<rect x="3" y="4" width="18" height="17" rx="2.5"/><path d="M3 9h18M8 2.5v3M16 2.5v3"/><circle cx="12" cy="15" r="1.4" fill="currentColor"/>'),
  mural: sv('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z"/><path d="M8.5 11h7M8.5 14.5h4"/>'),
  cursos: sv('<path d="M2 9.5 12 5l10 4.5L12 14z"/><path d="M6 11.5V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.5M22 9.5V15"/>'),
  sair: sv('<path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5M15 16l4-4-4-4M19 12H9"/>'),
  recarregar: sv('<path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6"/>'),
  mais: sv('<path d="M12 5v14M5 12h14"/>'),
  menu: sv('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  clipe: sv('<path d="m20.5 11.5-8.3 8.3a5.3 5.3 0 0 1-7.5-7.5l8.6-8.6a3.5 3.5 0 0 1 5 5l-8.6 8.6a1.8 1.8 0 0 1-2.5-2.5l7.9-7.9"/>'),
  arquivo: sv('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>'),
  link: sv('<path d="M10 14a3.5 3.5 0 0 0 5 0l3-3a3.5 3.5 0 0 0-5-5l-.5.5M14 10a3.5 3.5 0 0 0-5 0l-3 3a3.5 3.5 0 0 0 5 5l.5-.5"/>'),
  editar: sv('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>'),
  lixo: sv('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  voltar: sv('<path d="M15 18l-6-6 6-6"/>'),
  seta: sv('<path d="m9 18 6-6-6-6"/>'),
  baixar: sv('<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>'),
  importar: sv('<path d="M12 15V3M7 8l5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>'),
  copiar: sv('<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
  claude: sv('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>'),
  pino: sv('<path d="M9 3h6l-1 6 3 3v2H7v-2l3-3zM12 14v7"/>'),
  enviar: sv('<path d="M4 12 20 4l-6 16-3-7z"/><path d="m11 13 9-9"/>'),
  livro: sv('<path d="M12 6.5C10.3 5 7.8 4.5 4 4.5v14c3.8 0 6.3.5 8 2 1.7-1.5 4.2-2 8-2v-14c-3.8 0-6.3.5-8 2z"/><path d="M12 6.5v14"/>'),
  check: sv('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
};

/* ---------- cores dos cursos ---------- */
export const CORES = ['azul', 'verde', 'roxo', 'amarelo', 'vermelho', 'petroleo', 'rosa', 'marrom'];
export const corDe = curso => { const c = D(curso).cor; return CORES.includes(c) ? c : 'cinza'; };
export const tagCurso = (curso, { curto = false } = {}) => curso ? `<span class="tag c-${corDe(curso)}"><i></i>${esc(curto ? D(curso).sigla || D(curso).nome : D(curso).nome)}</span>` : '';
export const tagDono = it => it && !meu(it) ? `<span class="dono">${esc(primeiroNome(it.dono))}</span>` : '';

export const TIPOS_EVENTO = { prova: 'vermelho', entrega: 'amarelo', feriado: 'verde', 'acadêmico': 'azul', evento: 'roxo', estudo: 'petroleo' };

/* ---------- selects ---------- */
export const opts = (arr, v) => arr.map(o => Array.isArray(o)
  ? `<option value="${esc(o[0])}" ${String(o[0]) === String(v ?? '') ? 'selected' : ''}>${esc(o[1])}</option>`
  : `<option value="${esc(o)}" ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('');

export function selCurso(nome, valor, { vazio = 'escolha o curso', req = true } = {}) {
  const cs = meusCursos();
  if (!valor && ST.filtro.curso && cs.some(c => c.id === ST.filtro.curso)) valor = ST.filtro.curso;
  return `<select name="${nome}" ${req ? 'required' : ''}><option value="">${vazio}</option>${cs.map(c => `<option value="${c.id}" ${c.id === valor ? 'selected' : ''}>${esc(D(c).nome)}</option>`).join('')}</select>`;
}
// matérias agrupadas por curso; com "soCurso", também dá pra escolher só o curso (c:<id>)
export function selMateria(nome, valor, { vazio = 'escolha a matéria', req = true, soCurso = false } = {}) {
  const cs = meusCursos();
  const filtroC = ST.filtro.curso;
  return `<select name="${nome}" ${req ? 'required' : ''}><option value="">${vazio}</option>${cs.map(c => {
    const ms = minhasMaterias(c.id);
    if (!ms.length && !soCurso) return '';
    return `<optgroup label="${esc(D(c).nome)}">${soCurso ? `<option value="c:${c.id}" ${valor === 'c:' + c.id || (!valor && filtroC === c.id && !ms.length) ? 'selected' : ''}>${esc(D(c).nome)} · geral</option>` : ''}${ms.map(m => `<option value="${m.id}" ${m.id === valor ? 'selected' : ''}>${esc(D(m).nome)}${D(m).periodo ? ' · ' + esc(D(m).periodo) : ''}</option>`).join('')}</optgroup>`;
  }).join('')}</select>`;
}
// "c:<id>" ou id de matéria -> { curso, materia }
export const lerMateriaOuCurso = v => {
  if (!v) return { curso: '', materia: '' };
  if (v.startsWith('c:')) return { curso: v.slice(2), materia: '' };
  return { curso: D(pega(v)).curso || '', materia: v };
};

/* ---------- arquivos ---------- */
export const iconeArq = a => {
  const n = low(a.nome);
  const t = /\.pdf$/.test(n) ? 'PDF' : /\.(pptx?|key|odp)$/.test(n) ? 'PPT' : /\.(docx?|odt|rtf)$/.test(n) ? 'DOC' : /\.(xlsx?|csv|ods)$/.test(n) ? 'XLS' : /\.(png|jpe?g|webp|gif|heic)$/.test(n) ? 'IMG' : /\.(mp3|m4a|wav|ogg)$/.test(n) ? 'ÁUD' : /\.(mp4|mov|webm)$/.test(n) ? 'VÍD' : 'ARQ';
  return `<b class="ext e-${t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')}">${t}</b>`;
};
export const chipsArquivos = (arqs = [], { cat = true } = {}) => arqs.length ? `<div class="arqs">${arqs.map(a =>
  `<button type="button" class="arq" data-arq="${esc(a.path)}" data-nome="${esc(a.nome)}" title="abrir ${esc(a.nome)}">${iconeArq(a)}<span>${esc(a.nome)}</span>${cat && a.cat ? `<em>${esc(a.cat)}</em>` : ''}</button>`).join('')}</div>` : '';

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-arq]'); if (!b) return;
  e.preventDefault();
  const janela = window.open('', '_blank');
  try {
    const u = await linkArquivo({ path: b.dataset.arq, nome: b.dataset.nome });
    if (janela) janela.location.href = u; else location.href = u;
  } catch (err) { if (janela) janela.close(); toast(msgErro(err)); }
});

// campo de anexos dentro de um formulário
export function campoArquivos(arquivos = [], cats = null) {
  return `<div class="anexos" data-cats='${esc(JSON.stringify(cats || []))}'>
   <div class="anexos-lista">${(arquivos || []).map(a => linhaArq(a, cats, false)).join('')}</div>
   <label class="soltar"><input type="file" multiple hidden>${IC.clipe}<span><b>escolher arquivos</b> ou arrastar aqui</span><small>PDF, slides, fotos da prova… até 50 MB cada</small></label>
  </div>`;
}
const linhaArq = (a, cats, novo, i) => `<div class="anexo" ${novo ? `data-novo="${i}"` : `data-path="${esc(a.path)}" data-nome="${esc(a.nome)}" data-tam="${a.tam || 0}" data-mime="${esc(a.mime || '')}"`}>
  ${iconeArq(a)}<span class="nm">${esc(a.nome)}<small>${novo ? 'novo · ' : ''}${tamanho(a.tam || a.size)}</small></span>
  ${cats && cats.length ? `<select class="cat">${opts(cats, a.cat || cats[0])}</select>` : ''}
  <button type="button" class="x" title="tirar" aria-label="tirar">×</button></div>`;

// liga o campo; devolve uma função que envia os novos e retorna a lista final
export function ligarArquivos(box) {
  const area = box.querySelector('.anexos'); if (!area) return async () => [];
  const cats = JSON.parse(area.dataset.cats || '[]');
  const novos = [], removidos = [];
  const lista = area.querySelector('.anexos-lista'), input = area.querySelector('input[type=file]'), soltar = area.querySelector('.soltar');
  const add = files => { for (const f of files) { novos.push(f); const d = document.createElement('div'); d.innerHTML = linhaArq({ nome: f.name, tam: f.size }, cats, true, novos.length - 1); lista.appendChild(d.firstElementChild); } };
  input.onchange = () => { add(input.files); input.value = ''; };
  soltar.ondragover = e => { e.preventDefault(); soltar.classList.add('on'); };
  soltar.ondragleave = () => soltar.classList.remove('on');
  soltar.ondrop = e => { e.preventDefault(); soltar.classList.remove('on'); add(e.dataTransfer.files); };
  lista.onclick = e => {
    const x = e.target.closest('.x'); if (!x) return;
    const l = x.closest('.anexo');
    if (l.dataset.novo != null) novos[+l.dataset.novo] = null; else removidos.push(l.dataset.path);
    l.remove();
  };
  return async (aviso) => {
    const finais = [];
    let n = 0; const total = novos.filter(Boolean).length;
    for (const l of lista.querySelectorAll('.anexo')) {
      const cat = l.querySelector('.cat')?.value || undefined;
      if (l.dataset.novo != null) {
        const f = novos[+l.dataset.novo]; if (!f) continue;
        n++; aviso && aviso(`enviando arquivo ${n} de ${total}…`);
        const a = await enviarArquivo(f); finais.push(cat ? { ...a, cat } : a);
      } else finais.push({ path: l.dataset.path, nome: l.dataset.nome, tam: +l.dataset.tam || 0, mime: l.dataset.mime, ...(cat ? { cat } : {}) });
    }
    await removerArquivos(removidos);
    return finais;
  };
}

/* ---------- utilidades de formulário ---------- */
export const valores = f => Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]));

// roda uma ação de salvar mostrando erro bonitinho
export async function tentar(btn, fn) {
  const txt = btn ? btn.innerHTML : '';
  if (btn) { btn.disabled = true; }
  try { return await fn(t => { if (btn) btn.textContent = t; }); }
  catch (e) { console.error(e); toast(msgErro(e)); return false; }
  finally { if (btn && btn.isConnected) { btn.disabled = false; btn.innerHTML = txt; } }
}

export const vazio = (txt, botao = '') => `<div class="vazio">${txt}${botao ? `<div style="margin-top:12px">${botao}</div>` : ''}</div>`;
export const acoesDono = (it, extra = '') => meu(it) ? `<div class="mini-acts">${extra}<button class="ib" data-a="editar" data-id="${it.id}" title="editar">${IC.editar}</button><button class="ib perigo" data-a="apagar" data-id="${it.id}" title="apagar">${IC.lixo}</button></div>` : (extra ? `<div class="mini-acts">${extra}</div>` : '');
export { cursoDe };
