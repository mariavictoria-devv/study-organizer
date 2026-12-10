// Estudos · sistema de organização da faculdade (login, menu, filtros e navegação).
import { sb } from './config.js';
import { esc, toast, modal, conf2, msgErro } from './comum.js';
import { ligarEditores } from './editor.js';
import { ST, D, pega, meu, todos, carregarEspaco, carregarItens, criarEspaco, entrarEspaco, cursosVisiveis, mudarFiltro, outras, primeiroNome, apagar, apagarVarios, ouvir, pararDeOuvir, nomeDe } from './dados.js';
import { IC, ctx, FORMS, ACOES, corDe } from './ui.js';
import { pgInicio, pgNotas, pgMateriais, pgMateria } from './paginas1.js';
import { pgHorarios, pgCronograma, pgPresencas, pgCalendario, pgMural, pgCursos, pintarMural } from './paginas2.js';

const NAV = [
  ['', [['inicio', 'Visão geral', IC.inicio]]],
  ['estudos', [['materiais', 'Materiais de aula', IC.materiais], ['notas', 'Notas e provas', IC.notas], ['cronograma', 'Cronograma de estudos', IC.cronograma]]],
  ['rotina', [['horarios', 'Horários de aula', IC.horarios], ['presencas', 'Faltas e presenças', IC.presencas], ['calendario', 'Calendário', IC.calendario]]],
  ['juntas', [['mural', 'Mural', IC.mural]]],
  ['', [['cursos', 'Cursos e ajustes', IC.cursos]]],
];
const PAGINAS = { inicio: pgInicio, notas: pgNotas, materiais: pgMateriais, horarios: pgHorarios, cronograma: pgCronograma, presencas: pgPresencas, calendario: pgCalendario, mural: pgMural, cursos: pgCursos };
const SEM_FILTRO = new Set(['mural', 'cursos']);
const lerRota = () => (location.hash || '#inicio').slice(1).split('/');

/* ---------- moldura ---------- */
function moldura() {
  const eu = ST.membros.find(m => m.usuario === ST.eu) || {};
  const nome = eu.nome || (ST.sess.user.email || '').split('@')[0];
  document.getElementById('raiz').innerHTML = `<div class="app">
  <aside class="side" id="side">
   <div class="marca"><div class="av">${IC.livro}</div><div style="min-width:0"><b>${esc(ST.espaco.nome || 'Estudos')}</b><small>${esc(ST.membros.map(m => m.nome ? primeiroNome(m.usuario) : '').filter(Boolean).join(' e ') || 'organização da faculdade')}</small></div></div>
   <nav class="nav" id="nav"></nav>
   <div class="salvo"><i></i><span id="ao-vivo">tudo salvo · ao vivo</span></div>
  </aside>
  <div class="conteudo">
   <div class="topo"><div style="display:flex;gap:10px;align-items:flex-start;min-width:0"><button class="ic-btn menu-m" data-a="menu" aria-label="menu">${IC.menu}</button><div style="min-width:0"><h1 id="titulo"></h1><p class="sub" id="subt"></p></div></div>
    <div class="ferr"><button class="ic-btn" data-a="recarregar" title="atualizar">${IC.recarregar}</button>
     <div class="usuario"><span class="ini">${esc(nome.split(' ').map(p => p[0] || '').join('').slice(0, 2).toUpperCase() || '?')}</span><b>${esc(nome.split(' ')[0])}</b></div>
     <button class="ic-btn" data-a="sair" title="sair">${IC.sair}</button></div></div>
   <div class="filtros-g" id="filtros"></div>
   <main id="main"></main>
  </div></div>`;
}
ctx.moldura = moldura;
ctx.cab = (t, s) => { document.getElementById('titulo').textContent = t; document.getElementById('subt').textContent = s || ''; document.title = t + ' · Estudos'; };
ctx.conf2 = conf2;

function naoLidas() {
  let lido = ''; try { lido = localStorage.getItem('fac-lido-' + ST.eu) || ''; } catch (e) {}
  return todos('mensagem').filter(m => !meu(m) && m.criado_em > lido).length;
}
function pintarNav(base) {
  const nl = base === 'mural' ? 0 : naoLidas();
  document.getElementById('nav').innerHTML = NAV.map(([g, itens]) => (g ? `<div class="grupo">${g}</div>` : '<div class="grupo-v"></div>') + itens.map(([k, t, ic]) =>
    `<a href="#${k}" class="${k === base ? 'on' : ''}">${ic}<span>${t}</span>${k === 'mural' && nl ? `<span class="nb">${nl}</span>` : ''}</a>`).join('')).join('');
}
function pintarFiltros(base) {
  const el = document.getElementById('filtros');
  if (SEM_FILTRO.has(base)) { el.innerHTML = ''; el.hidden = true; return; }
  el.hidden = false;
  const os = outras(), f = ST.filtro;
  const pessoas = [['eu', 'minhas'], ...os.map(o => [o.usuario, 'da ' + primeiroNome(o.usuario)]), ...(os.length ? [['todas', 'das duas']] : [])];
  const cs = cursosVisiveis();
  el.innerHTML = `${pessoas.length > 1 ? `<div class="base">${pessoas.map(([v, t]) => `<button data-a="filtro" data-k="pessoa" data-v="${v}" class="${f.pessoa === v ? 'on' : ''}">${esc(t)}</button>`).join('')}</div>` : ''}
   <div class="chips">${[['', 'todos os cursos'], ...cs.map(c => [c.id, (D(c).sigla || D(c).nome) + (f.pessoa === 'todas' && !meu(c) ? ' · ' + primeiroNome(c.dono) : ''), corDe(c)])].map(([v, t, cor]) =>
    `<button data-a="filtro" data-k="curso" data-v="${v}" class="chip ${f.curso === v ? 'on' : ''} ${cor ? 'c-' + cor : ''}">${cor ? '<i></i>' : ''}${esc(t)}</button>`).join('')}</div>`;
}

/* ---------- navegação ---------- */
let rolar = false;
function render() {
  if (!ST.espaco || !document.getElementById('main')) return;
  const [base, a, b] = lerRota();
  document.body.classList.remove('menu-aberto');
  const pg = base === 'materia' ? 'materiais' : PAGINAS[base] ? base : 'inicio';
  pintarNav(pg); pintarFiltros(base === 'materia' ? 'materia' : pg);
  const main = document.getElementById('main'), y = window.scrollY;
  if (base === 'materia') pgMateria(main, a, b || 'materiais'); else PAGINAS[pg](main, pg === base ? a : undefined);
  if (rolar) { window.scrollTo(0, 0); rolar = false; } else window.scrollTo(0, y);
}
ctx.render = render;
window.addEventListener('hashchange', () => { rolar = true; render(); });

/* ---------- mudanças vindas da outra (tempo real) ---------- */
let pend = null;
function aoMudarRemoto(it, como) {
  if (it.tipo === 'mensagem' && como === 'novo' && !meu(it) && lerRota()[0] !== 'mural') toast(`${primeiroNome(it.dono)} mandou um recado no mural`);
  clearTimeout(pend);
  pend = setTimeout(() => {
    if (lerRota()[0] === 'mural' && document.getElementById('msgs')) { pintarMural(); try { localStorage.setItem('fac-lido-' + ST.eu, new Date().toISOString()); } catch (e) {} return; }
    const ocupada = document.querySelector('.mdl') || (document.activeElement && document.activeElement.matches('input,textarea,select,[contenteditable]'));
    if (ocupada) { const base = lerRota()[0]; pintarNav(base === 'materia' ? 'materiais' : base); return; }
    render();
  }, 300);
}

/* ---------- cliques ---------- */
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  const a = b.dataset.a;
  if (b.tagName === 'A' && !b.getAttribute('href')) e.preventDefault();
  if (a === 'menu') return document.body.classList.toggle('menu-aberto');
  if (a === 'filtro') { mudarFiltro(b.dataset.k, b.dataset.v); return render(); }
  if (a === 'sair') { pararDeOuvir(); await sb.auth.signOut(); return; }
  if (a === 'recarregar') { try { await carregarItens(); render(); toast('atualizado'); } catch (err) { toast(msgErro(err)); } return; }
  if (a === 'editar') { const it = pega(b.dataset.id); if (it && FORMS[it.tipo]) FORMS[it.tipo](it.id); return; }
  if (a === 'apagar') return apagarItem(b);
  if (ACOES[a]) return ACOES[a](b, e);
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button][data-a]')) { e.preventDefault(); e.target.click(); } });
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.f && ACOES['f:' + el.dataset.f]) return ACOES['f:' + el.dataset.f](el.value);
  if (el.id === 'dia-pres') return ACOES['f:dia-pres'](el.value);
});
document.addEventListener('click', e => { if (document.body.classList.contains('menu-aberto') && !e.target.closest('.side') && !e.target.closest('[data-a=menu]')) document.body.classList.remove('menu-aberto'); });

async function apagarItem(b) {
  const it = pega(b.dataset.id); if (!it) return;
  // apagar matéria leva junto o que é dela; curso só sem matérias
  let junto = [];
  if (it.tipo === 'curso') {
    const ms = todos('materia').filter(m => D(m).curso === it.id);
    if (ms.length) return toast(`esse curso tem ${ms.length} matéria${ms.length > 1 ? 's' : ''}. apague as matérias antes.`);
    junto = [...ST.itens.values()].filter(x => meu(x) && D(x).curso === it.id && !D(x).materia);
  }
  if (it.tipo === 'materia') junto = [...ST.itens.values()].filter(x => meu(x) && D(x).materia === it.id);
  if (!conf2(b, junto.length ? `apagar com ${junto.length} item${junto.length > 1 ? 's' : ''}?` : 'certeza?')) return;
  try {
    if (junto.length) await apagarVarios(junto);
    await apagar(it);
    document.querySelectorAll('.mdl').forEach(m => m.remove()); document.body.classList.remove('travado');
    toast('apagado');
    if (it.tipo === 'materia' && lerRota()[0] === 'materia') location.hash = '#materiais'; else render();
  } catch (err) { toast(msgErro(err)); }
}

/* ---------- entrar ---------- */
function telaEntrar(modo = 'entrar', aviso = '') {
  const criar = modo === 'criar';
  document.title = 'Estudos';
  document.getElementById('raiz').innerHTML = `<div class="entrar"><div class="box">
   <div class="av">${IC.livro}</div><h1>Estudos</h1><p class="sub">organização da faculdade, juntas</p>
   <form id="fl" autocomplete="on">
    <label class="f">e-mail<input type="email" name="email" required autocomplete="email"></label>
    <label class="f">senha<input type="password" name="senha" required minlength="6" autocomplete="${criar ? 'new-password' : 'current-password'}"></label>
    <p class="msg ${aviso ? 'ok' : ''}" id="err" ${aviso ? '' : 'hidden'}>${esc(aviso)}</p>
    <button class="btn" type="submit">${criar ? 'Criar conta' : 'Entrar'}</button>
    ${criar ? '' : '<p class="lk"><button type="button" id="esqueci">esqueci minha senha</button></p>'}
    <p class="lk">${criar ? 'já tem conta? <button type="button" id="troca">entrar</button>' : 'primeira vez? <button type="button" id="troca">criar conta</button>'}</p>
   </form></div></div>`;
  const f = document.getElementById('fl'), err = document.getElementById('err');
  const volta = location.href.split('#')[0].split('?')[0];
  const erro = t => { err.className = 'msg'; err.textContent = t; err.hidden = false; };
  document.getElementById('troca').onclick = () => telaEntrar(criar ? 'entrar' : 'criar');
  const esq = document.getElementById('esqueci');
  if (esq) esq.onclick = async () => {
    const email = f.email.value.trim(); if (!email) return erro('escreva seu e-mail primeiro');
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: volta });
    if (error) return erro(msgErro(error));
    err.className = 'msg ok'; err.textContent = 'enviamos um link pro seu e-mail pra criar uma senha nova'; err.hidden = false;
  };
  f.onsubmit = async e => {
    e.preventDefault(); err.hidden = true; const bt = f.querySelector('[type=submit]'); bt.disabled = true;
    const email = f.email.value.trim(), password = f.senha.value;
    const r = criar ? await sb.auth.signUp({ email, password, options: { emailRedirectTo: volta } }) : await sb.auth.signInWithPassword({ email, password });
    bt.disabled = false;
    if (r.error) return erro(msgErro(r.error));
    if (criar && !r.data.session) telaEntrar('entrar', 'conta criada! enviamos um link pro seu e-mail. clique nele e depois entre aqui.');
  };
}

// primeira vez: criar o espaço das duas ou entrar com o código
function telaEspaco() {
  document.getElementById('raiz').innerHTML = `<div class="entrar"><div class="box larga">
   <div class="av">${IC.livro}</div><h1>Vamos começar</h1><p class="sub">uma de vocês cria o espaço; a outra entra com o código</p>
   <div class="base dupla"><button class="on" data-m="criar">criar o espaço</button><button data-m="entrar">entrar com código</button></div>
   <form id="fe" style="margin-top:16px">
    <label class="f">seu nome<input name="nome" required placeholder="Maria" autocomplete="given-name"></label>
    <label class="f" id="l-esp">nome do espaço<input name="espaco" value="Estudos"></label>
    <label class="f" id="l-cod" hidden>código que a outra te passou<input name="codigo" placeholder="A1B2C3" style="text-transform:uppercase;letter-spacing:.12em"></label>
    <p class="msg" id="err" hidden></p>
    <button class="btn" type="submit">Criar espaço</button>
    <p class="lk"><button type="button" id="sair-e">sair</button></p>
   </form></div></div>`;
  let modo = 'criar';
  const f = document.getElementById('fe'), err = document.getElementById('err');
  document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
    modo = b.dataset.m; document.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('on', x === b));
    document.getElementById('l-esp').hidden = modo !== 'criar'; document.getElementById('l-cod').hidden = modo === 'criar';
    f.codigo.required = modo !== 'criar'; f.querySelector('[type=submit]').textContent = modo === 'criar' ? 'Criar espaço' : 'Entrar no espaço';
  });
  document.getElementById('sair-e').onclick = () => sb.auth.signOut();
  f.onsubmit = async e => {
    e.preventDefault(); err.hidden = true; const bt = f.querySelector('[type=submit]'); bt.disabled = true;
    try {
      if (modo === 'criar') await criarEspaco(f.espaco.value.trim(), f.nome.value.trim());
      else await entrarEspaco(f.codigo.value.trim(), f.nome.value.trim());
      await entrou();
    } catch (x) { err.textContent = msgErro(x); err.hidden = false; bt.disabled = false; }
  };
}

function telaFaltaBanco() {
  document.getElementById('raiz').innerHTML = `<div class="entrar"><div class="box larga"><div class="av">${IC.livro}</div><h1>Falta um passo no Supabase</h1>
  <p class="sub" style="margin-bottom:14px">abra o Supabase → <b>SQL Editor</b> → <b>New query</b>, cole todo o arquivo <b>supabase/estudos.sql</b> e clique em <b>Run</b>. depois recarregue esta página.</p>
  <button class="btn" onclick="location.reload()">Recarregar</button><p class="lk" style="margin-top:12px"><button type="button" id="sair-e">sair</button></p></div></div>`;
  document.getElementById('sair-e').onclick = () => sb.auth.signOut();
}

async function entrou() {
  document.getElementById('raiz').innerHTML = '<div class="entrar"><p class="nota">carregando…</p></div>';
  try {
    if (!(await carregarEspaco())) return telaEspaco();
    await carregarItens();
  } catch (e) {
    console.error(e);
    if (ST.semTabela) return telaFaltaBanco();
    document.getElementById('raiz').innerHTML = `<div class="entrar"><div class="box"><h1>Não consegui carregar</h1><p class="sub">${esc(msgErro(e))}</p><button class="btn" onclick="location.reload()">Tentar de novo</button></div></div>`;
    return;
  }
  if (/=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search + '#inicio');
  moldura(); render();
  ouvir(aoMudarRemoto);
}

ligarEditores();
sb.auth.onAuthStateChange((ev, s) => {
  const antes = ST.sess?.user?.id || null, agora = s?.user?.id || null;
  ST.sess = s; ST.eu = agora;
  if (ev === 'PASSWORD_RECOVERY') setTimeout(pedirSenhaNova, 300);
  if (ev === 'INITIAL_SESSION' || antes !== agora) setTimeout(() => (agora ? entrou() : (pararDeOuvir(), ST.espaco = null, telaEntrar())), 0);
});
function pedirSenhaNova() {
  modal(`<h3>Criar senha nova</h3><form id="fs" style="display:grid;gap:12px;margin-top:14px"><label class="f">senha nova<input type="password" name="s" minlength="6" required autocomplete="new-password"></label></form>
  <div class="macts"><button class="btn" id="sav">Salvar senha</button></div>`, {
    onOpen: (box, fechar) => { box.querySelector('#sav').onclick = async () => { const f = box.querySelector('#fs'); if (!f.reportValidity()) return; const { error } = await sb.auth.updateUser({ password: f.s.value }); if (error) return toast(msgErro(error)); fechar(); toast('senha nova salva'); }; },
  });
}
