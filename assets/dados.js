// Tudo o que é salvo no banco passa por aqui.
import { sb } from './config.js';
import { slug, semAcento } from './comum.js';

export const ST = {
  sess: null, eu: null, espaco: null, membros: [],
  itens: new Map(),
  filtro: { pessoa: 'eu', curso: '' },
  semTabela: false,
};

/* ---------- carregar ---------- */
export async function carregarEspaco() {
  const { data: mem, error } = await sb.from('fac_membros').select('espaco, usuario, nome').eq('usuario', ST.eu);
  if (error) { ST.semTabela = /fac_|relation|schema cache|does not exist/i.test(error.message); throw error; }
  ST.semTabela = false;
  if (!mem.length) { ST.espaco = null; return false; }
  let escolhido = mem[0].espaco;
  try { const s = localStorage.getItem('fac-espaco-' + ST.eu); if (s && mem.some(m => m.espaco === s)) escolhido = s; } catch (e) {}
  const [{ data: esp }, { data: todos }] = await Promise.all([
    sb.from('fac_espacos').select('*').eq('id', escolhido).single(),
    sb.from('fac_membros').select('espaco, usuario, nome').eq('espaco', escolhido),
  ]);
  ST.espaco = esp; ST.membros = todos || [];
  return true;
}
export async function carregarItens() {
  const todos = []; let de = 0;
  for (;;) {
    const { data, error } = await sb.from('fac_itens').select('*').eq('espaco', ST.espaco.id).order('criado_em').range(de, de + 999);
    if (error) throw error;
    todos.push(...data); if (data.length < 1000) break; de += 1000;
  }
  ST.itens = new Map(todos.map(i => [i.id, i]));
  lerFiltro();
}

/* ---------- filtros (de quem / qual curso) ---------- */
function lerFiltro() {
  try { const f = JSON.parse(localStorage.getItem('fac-filtro-' + ST.eu)); if (f) ST.filtro = { ...ST.filtro, ...f }; } catch (e) {}
  if (ST.filtro.pessoa !== 'eu' && ST.filtro.pessoa !== 'todas' && !ST.membros.some(m => m.usuario === ST.filtro.pessoa)) ST.filtro.pessoa = 'eu';
  if (ST.filtro.curso && !ST.itens.has(ST.filtro.curso)) ST.filtro.curso = '';
}
export function mudarFiltro(k, v) {
  ST.filtro[k] = v;
  if (k === 'pessoa' && ST.filtro.curso && !passaPessoa(ST.itens.get(ST.filtro.curso))) ST.filtro.curso = '';
  try { localStorage.setItem('fac-filtro-' + ST.eu, JSON.stringify(ST.filtro)); } catch (e) {}
}
export const passaPessoa = it => !!it && (ST.filtro.pessoa === 'todas' || (ST.filtro.pessoa === 'eu' ? it.dono === ST.eu : it.dono === ST.filtro.pessoa));

/* ---------- consultas ---------- */
export const todos = tipo => [...ST.itens.values()].filter(i => i.tipo === tipo);
export const pega = id => id ? ST.itens.get(id) || null : null;
export const meu = it => it && it.dono === ST.eu;
export const D = it => (it && it.dados) || {};

export function cursoDe(it) {
  if (!it) return null;
  if (it.tipo === 'curso') return it;
  const d = D(it);
  if (d.materia) { const m = pega(d.materia); if (m) return pega(D(m).curso); }
  if (d.curso) return pega(d.curso);
  return null;
}
export const materiaDe = it => it && it.tipo === 'materia' ? it : pega(D(it).materia);

// itens visíveis com os filtros do topo
export function visiveis(tipo, { ignorarCurso = false } = {}) {
  return todos(tipo).filter(it => {
    if (!passaPessoa(it)) return false;
    if (ignorarCurso || !ST.filtro.curso) return true;
    const c = cursoDe(it);
    return c ? c.id === ST.filtro.curso : !it.dados?.materia && !it.dados?.curso; // sem curso: aparece em todos
  });
}
export const cursosVisiveis = () => todos('curso').filter(passaPessoa).sort(porNome);
export const meusCursos = () => todos('curso').filter(meu).sort(porNome);
export const minhasMaterias = (curso) => todos('materia').filter(m => meu(m) && (!curso || D(m).curso === curso)).sort(porNome);
export const porNome = (a, b) => (D(a).nome || D(a).titulo || '').localeCompare(D(b).nome || D(b).titulo || '', 'pt-BR', { numeric: true });

// a mesma matéria cadastrada pelas duas (mesmo nome) — usada pra mostrar as anotações uma da outra
const chave = s => semAcento(s).replace(/[^a-z0-9]+/g, ' ').trim();
export const gemeas = m => todos('materia').filter(x => x.id === m.id || chave(D(x).nome) === chave(D(m).nome));

export const nomeDe = uid => {
  if (!uid) return '';
  const m = ST.membros.find(x => x.usuario === uid);
  return (m && m.nome) || (uid === ST.eu ? 'eu' : 'colega');
};
// primeiro nome; se as duas tiverem o mesmo primeiro nome, usa os dois primeiros
export const primeiroNome = uid => {
  const n = nomeDe(uid).trim(), p = n.split(/\s+/);
  const iguais = ST.membros.some(m => m.usuario !== uid && (m.nome || '').trim().split(/\s+/)[0].toLowerCase() === p[0].toLowerCase());
  return iguais && p.length > 1 ? p.slice(0, 2).join(' ') : p[0];
};
export const outras = () => ST.membros.filter(m => m.usuario !== ST.eu);

/* ---------- gravar ---------- */
export async function criar(tipo, dados) {
  const { data, error } = await sb.from('fac_itens').insert({ espaco: ST.espaco.id, tipo, dados }).select().single();
  if (error) throw error;
  ST.itens.set(data.id, data); return data;
}
export async function criarVarios(tipo, lista) {
  if (!lista.length) return [];
  const { data, error } = await sb.from('fac_itens').insert(lista.map(dados => ({ espaco: ST.espaco.id, tipo, dados }))).select();
  if (error) throw error;
  data.forEach(d => ST.itens.set(d.id, d)); return data;
}
export async function atualizar(it, dados) {
  const novo = { ...D(it), ...dados };
  const { data, error } = await sb.from('fac_itens').update({ dados: novo, atualizado_em: new Date().toISOString() }).eq('id', it.id).select().single();
  if (error) throw error;
  if (!data) throw new Error('só quem criou pode mexer nisso.');
  ST.itens.set(data.id, data); return data;
}
export async function apagar(it) {
  const { error } = await sb.from('fac_itens').delete().eq('id', it.id);
  if (error) throw error;
  ST.itens.delete(it.id);
  const arqs = (D(it).arquivos || []).map(a => a.path).filter(Boolean);
  if (arqs.length) sb.storage.from('faculdade').remove(arqs).catch(() => {});
}
export async function apagarVarios(lista) {
  const ids = lista.map(i => i.id);
  for (let i = 0; i < ids.length; i += 200) {
    const { error } = await sb.from('fac_itens').delete().in('id', ids.slice(i, i + 200));
    if (error) throw error;
  }
  ids.forEach(id => ST.itens.delete(id));
  const arqs = lista.flatMap(it => (D(it).arquivos || []).map(a => a.path)).filter(Boolean);
  if (arqs.length) sb.storage.from('faculdade').remove(arqs).catch(() => {});
}

/* ---------- arquivos ---------- */
export async function enviarArquivo(file) {
  const ponto = file.name.lastIndexOf('.');
  const base = slug(ponto > 0 ? file.name.slice(0, ponto) : file.name) || 'arquivo';
  const ext = ponto > 0 ? slug(file.name.slice(ponto + 1)).slice(0, 8) : '';
  const path = `${ST.espaco.id}/${ST.eu}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}-${base}${ext ? '.' + ext : ''}`;
  const { error } = await sb.storage.from('faculdade').upload(path, file, { contentType: file.type || 'application/octet-stream', upsert: false });
  if (error) throw error;
  return { path, nome: file.name, tam: file.size, mime: file.type || '' };
}
export async function removerArquivos(paths) {
  if (paths.length) await sb.storage.from('faculdade').remove(paths).catch(() => {});
}
export async function linkArquivo(a, baixar = false) {
  const { data, error } = await sb.storage.from('faculdade').createSignedUrl(a.path, 3600, baixar ? { download: a.nome } : undefined);
  if (error) throw error;
  return data.signedUrl;
}

/* ---------- espaço ---------- */
export async function criarEspaco(nome, meuNome) {
  const { data, error } = await sb.rpc('fac_criar_espaco', { p_nome: nome, p_meu_nome: meuNome });
  if (error) throw error;
  try { localStorage.setItem('fac-espaco-' + ST.eu, data); } catch (e) {}
  return data;
}
export async function entrarEspaco(codigo, meuNome) {
  const { data, error } = await sb.rpc('fac_entrar_espaco', { p_codigo: codigo, p_meu_nome: meuNome });
  if (error) throw error;
  try { localStorage.setItem('fac-espaco-' + ST.eu, data); } catch (e) {}
  return data;
}
export async function mudarMeuNome(nome) {
  const { error } = await sb.from('fac_membros').update({ nome }).eq('espaco', ST.espaco.id).eq('usuario', ST.eu);
  if (error) throw error;
  const m = ST.membros.find(x => x.usuario === ST.eu); if (m) m.nome = nome;
}

/* ---------- tempo real ---------- */
let canal = null;
export function ouvir(aoMudar) {
  if (canal) sb.removeChannel(canal);
  canal = sb.channel('fac-' + ST.espaco.id)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'fac_itens', filter: `espaco=eq.${ST.espaco.id}` }, p => { ST.itens.set(p.new.id, p.new); aoMudar(p.new, 'novo'); })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'fac_itens', filter: `espaco=eq.${ST.espaco.id}` }, p => { ST.itens.set(p.new.id, p.new); aoMudar(p.new, 'mudou'); })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'fac_itens' }, p => { const id = p.old && p.old.id; if (id && ST.itens.has(id)) { const it = ST.itens.get(id); ST.itens.delete(id); aoMudar(it, 'saiu'); } })
    .subscribe();
}
export function pararDeOuvir() { if (canal) { sb.removeChannel(canal); canal = null; } }
