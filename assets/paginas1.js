// Visão geral, notas e provas, materiais de aula (e a página de cada matéria).
import { esc, num, nota1, toast, copiar, modal, hojeIso, somaDias, dataBR, dataCurta, dataLonga, diaSemana, diasAte, DIAS, quando, semAcento } from './comum.js';
import { editor, valorEditor, limpar, textoPuro, vazioHtml } from './editor.js';
import { ST, D, pega, meu, todos, visiveis, cursosVisiveis, cursoDe, materiaDe, gemeas, passaPessoa, primeiroNome, nomeDe, criar, criarVarios, atualizar, porNome, meusCursos, minhasMaterias } from './dados.js';
import { IC, ctx, FORMS, ACOES, tagCurso, tagDono, opts, selMateria, selCurso, chipsArquivos, campoArquivos, ligarArquivos, valores, tentar, vazio, acoesDono, corDe, TIPOS_EVENTO } from './ui.js';

const cab = (t, s) => ctx.cab(t, s);

/* =====================================================================
   médias
   ===================================================================== */
export function mediaDe(avs) {
  let s = 0, p = 0;
  for (const a of avs) { const d = D(a), n = num(d.nota), v = num(d.valor) || 10, w = num(d.peso) ?? 1; if (n == null) continue; s += n / v * 10 * w; p += w; }
  return p ? s / p : null;
}
const corMedia = m => m == null ? '' : m >= 7 ? 'verde' : m >= 5 ? 'amarelo' : 'vermelho';

// nota final da matéria conforme a regra do curso:
// "soma" (padrão, como na Unigranrio): soma os pontos de todas as avaliações
// "media": média ponderada, de 0 a 10
export const regraDe = curso => D(curso).calculo === 'media' ? 'media' : 'soma';
export function notaFinal(avs, curso) {
  const comNota = avs.filter(a => num(D(a).nota) != null);
  if (!comNota.length) return null;
  const minimo = num(D(curso).aprovacao);
  if (regraDe(curso) === 'media') {
    const v = mediaDe(comNota);
    return { regra: 'media', v, texto: nota1(Math.round(v * 10) / 10), rot: 'média', cor: minimo != null ? (v >= minimo ? 'verde' : 'vermelho') : corMedia(v) };
  }
  const obtido = comNota.reduce((t, a) => t + num(D(a).nota), 0), vale = avs.reduce((t, a) => t + (num(D(a).valor) || 0), 0);
  const r = x => nota1(Math.round(x * 100) / 100);
  return { regra: 'soma', v: obtido, vale, texto: r(obtido) + (vale ? ` de ${r(vale)}` : ''), rot: 'total de pontos', cor: minimo != null ? (obtido >= minimo ? 'verde' : 'amarelo') : '' };
}
// aproveitamento (% dos pontos que valiam), pra comparar cursos com regras diferentes
const aproveitamento = avs => { const c = avs.filter(a => num(D(a).nota) != null); const vale = c.reduce((t, a) => t + (num(D(a).valor) || 10), 0); return vale ? c.reduce((t, a) => t + num(D(a).nota), 0) / vale * 100 : null; };

/* =====================================================================
   VISÃO GERAL
   ===================================================================== */
export function pgInicio(main) {
  const eu = ST.membros.find(m => m.usuario === ST.eu);
  const hoje = hojeIso(), dow = new Date().getDay(), fim = somaDias(hoje, 15);
  const cursos = cursosVisiveis().filter(c => !ST.filtro.curso || c.id === ST.filtro.curso);
  const mats = visiveis('materia'), avs = visiveis('avaliacao'), pres = visiveis('presenca'), ests = visiveis('estudo'), evs = visiveis('evento');
  cab(`Olá, ${eu && eu.nome ? primeiroNome(ST.eu) : 'tudo bem'}!`, `${diaSemana(hoje)}, ${dataLonga(hoje)} · ${ST.filtro.pessoa === 'todas' ? 'tudo das duas' : ST.filtro.pessoa === 'eu' ? 'suas coisas' : 'coisas da ' + primeiroNome(ST.filtro.pessoa)}`);

  if (!todos('curso').some(meu)) {
    main.innerHTML = `<div class="card boas"><h2>Comece cadastrando seus cursos</h2><p class="desc">Cada curso separa as matérias, notas, materiais, horários e faltas. Depois é só filtrar lá em cima pra ver um de cada vez, ou tudo junto.</p>
      <div class="rapidos">${[['Direito', 'graduação'], ['Pós-graduação', 'pós-graduação'], ['Gestão Comercial', 'tecnólogo'], ['Concurso', 'concurso'], ['Outro curso', 'outro']].map(([n, t]) => `<button class="btn claro" data-a="curso-rapido" data-nome="${n}" data-tipo="${t}">${IC.mais}${n}</button>`).join('')}</div></div>
      ${ST.membros.length < 2 ? cartaoConvite() : ''}`;
    return;
  }

  // próximas provas/eventos
  const proximos = [
    ...evs.filter(e => (D(e).fim || D(e).data) >= hoje && D(e).data <= fim).map(e => ({ data: D(e).data, fim: D(e).fim, titulo: D(e).titulo, tipo: D(e).tipo || 'evento', it: e })),
    ...avs.filter(a => D(a).data && D(a).data >= hoje && D(a).data <= fim).map(a => ({ data: D(a).data, titulo: `${D(a).nome || 'avaliação'} · ${D(materiaDe(a)).nome || ''}`, tipo: 'prova', it: a })),
  ].sort((a, b) => (a.data < hoje ? hoje : a.data).localeCompare(b.data < hoje ? hoje : b.data));
  const prox = [...avs.filter(a => D(a).data >= hoje).map(a => D(a).data), ...evs.filter(e => D(e).tipo === 'prova' && D(e).data >= hoje).map(e => D(e).data)].sort()[0];

  const aprov = aproveitamento(avs);
  const faltas = pres.filter(p => D(p).fui === 'não').reduce((s, p) => s + (num(D(p).tempos) || 1), 0);
  const seg = somaDias(hoje, -((dow + 6) % 7)), dom = somaDias(seg, 6);
  const semana = ests.filter(e => D(e).data >= seg && D(e).data <= dom), feitos = semana.filter(e => D(e).feito).length;

  const aulasHoje = visiveis('horario').filter(h => +D(h).dia === dow).sort((a, b) => (D(a).inicio || '').localeCompare(D(b).inicio || ''));
  const estHoje = ests.filter(e => D(e).data === hoje).sort((a, b) => (D(a).inicio || '').localeCompare(D(b).inicio || ''));
  const msgs = todos('mensagem').sort((a, b) => b.criado_em.localeCompare(a.criado_em));
  const avisos = msgs.filter(m => D(m).aviso), ultimas = msgs.filter(m => !D(m).aviso).slice(0, 3);

  const porMat = mats.map(m => ({ m, avs: avs.filter(a => D(a).materia === m.id) })).filter(x => x.avs.length)
    .map(x => ({ ...x, fin: notaFinal(x.avs, cursoDe(x.m)) })).sort((a, b) => porNome(a.m, b.m));

  main.innerHTML = `
  <div class="hero">
    <div class="hero-txt"><div class="hero-cursos">${cursos.map(c => tagCurso(c)).join('') || '<span class="nota">nenhum curso nesse filtro</span>'}</div></div>
    ${prox ? `<div class="falta"><b>${diasAte(prox) === 0 ? 'hoje' : diasAte(prox)}</b><span>${diasAte(prox) === 0 ? 'tem prova' : diasAte(prox) === 1 ? 'dia pra próxima prova' : 'dias pra próxima prova'}</span></div>` : '<div class="falta"><b>—</b><span>nenhuma prova marcada</span></div>'}
  </div>
  <div class="stats">
    <div class="stat"><b>${mats.length}</b><span>matérias</span></div>
    <div class="stat"><b>${aprov == null ? '—' : Math.round(aprov) + '%'}</b><span>dos pontos conquistados</span></div>
    <div class="stat"><b>${faltas}</b><span>faltas registradas</span></div>
    <div class="stat"><b>${feitos}<small>/${semana.length}</small></b><span>estudos feitos na semana</span></div>
  </div>
  <div class="duas">
    <div class="card"><div class="card-top"><h2>Hoje</h2><a href="#cronograma">cronograma ${IC.seta}</a></div>
      ${aulasHoje.length || estHoje.length ? `<div class="lista-linhas">
        ${aulasHoje.map(h => { const m = materiaDe(h), c = cursoDe(h); return `<div class="ll"><span class="hora">${esc(D(h).inicio || '')}</span><div class="ll-txt"><b>${esc(D(m).nome || 'aula')}</b><small>aula${D(h).sala ? ' · ' + esc(D(h).sala) : ''}${tagDono(h)}</small></div>${tagCurso(c, { curto: true })}</div>`; }).join('')}
        ${estHoje.map(e => { const c = cursoDe(e); return `<button class="ll" data-a="ver-estudo" data-id="${e.id}"><span class="hora">${esc(D(e).inicio || '—')}</span><div class="ll-txt"><b class="${D(e).feito ? 'riscado' : ''}">${esc(D(e).titulo)}</b><small>estudo${D(e).tipo ? ' · ' + esc(D(e).tipo) : ''}${tagDono(e)}</small></div>${tagCurso(c, { curto: true })}</button>`; }).join('')}
      </div>` : '<p class="nota">nada marcado pra hoje.</p>'}
    </div>
    <div class="card"><div class="card-top"><h2>Próximos 15 dias</h2><a href="#calendario">calendário ${IC.seta}</a></div>
      ${proximos.length ? `<div class="lista-linhas">${proximos.slice(0, 8).map(p => `<div class="ll"><span class="dia"><b>${dataCurta(p.data < hoje ? hoje : p.data).split('/')[0]}</b>${['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][+p.data.slice(5, 7) - 1]}</span><div class="ll-txt"><b>${esc(p.titulo)}</b><small>${p.fim ? 'até ' + dataCurta(p.fim) + ' · ' : ''}${diasAte(p.data) <= 0 ? 'hoje' : diasAte(p.data) === 1 ? 'amanhã' : 'em ' + diasAte(p.data) + ' dias'}${tagDono(p.it)}</small></div><span class="pill ${TIPOS_EVENTO[p.tipo] || ''}">${esc(p.tipo)}</span></div>`).join('')}</div>` : '<p class="nota">nada nos próximos 15 dias.</p>'}
    </div>
  </div>
  <div class="duas">
    <div class="card"><div class="card-top"><h2>Mural</h2><a href="#mural">abrir ${IC.seta}</a></div>
      ${avisos.length || ultimas.length ? `<div class="lista-linhas">${[...avisos.slice(0, 3), ...ultimas].map(m => `<a class="ll" href="#mural"><span class="av-p ${m.dono === ST.eu ? 'eu' : ''}">${esc(primeiroNome(m.dono).slice(0, 1).toUpperCase())}</span><div class="ll-txt"><b>${D(m).aviso ? '<span class="pill amarelo">aviso</span> ' : ''}${esc(textoPuro(D(m).html).slice(0, 110))}</b><small>${esc(primeiroNome(m.dono))} · ${quando(m.criado_em)}</small></div></a>`).join('')}</div>` : '<p class="nota">nenhuma mensagem ainda.</p>'}
    </div>
    <div class="card"><div class="card-top"><h2>Notas por matéria</h2><a href="#notas">notas ${IC.seta}</a></div>
      ${porMat.length ? `<table class="mini"><tbody>${porMat.map(x => `<tr><td>${esc(D(x.m).nome)} ${tagDono(x.m)}<span class="sub">${x.avs.length} avaliaç${x.avs.length > 1 ? 'ões' : 'ão'}</span></td><td><span class="pill ${x.fin ? x.fin.cor : ''}">${x.fin ? x.fin.texto + (x.fin.regra === 'soma' ? ' pts' : '') : 'sem nota'}</span></td></tr>`).join('')}</tbody></table>` : '<p class="nota">quando lançar notas, o total de cada matéria aparece aqui.</p>'}
    </div>
  </div>
  ${ST.membros.length < 2 ? cartaoConvite() : ''}`;
}
export const cartaoConvite = () => `<div class="card convite"><div><h2>Chame a outra pra esse espaço</h2><p class="desc">Ela cria a conta dela no mesmo link e, na primeira tela, escolhe <b>entrar com código</b>.</p></div><button class="codigo" data-a="copiar-codigo" title="copiar">${esc(ST.espaco.codigo)}${IC.copiar}</button></div>`;

/* =====================================================================
   NOTAS E PROVAS
   ===================================================================== */
const TIPOS_AV = ['prova', 'trabalho', 'seminário', 'exercício', 'simulado', 'outro'];
const CATS_AV = ['prova corrigida', 'gabarito', 'trabalho', 'outro'];

// modelos de avaliação da Unigranrio: criam as avaliações já prontas, é só preencher a nota
export const MODELOS = {
  presencial: { nome: 'presencial', av: [['TA - N1', 'trabalho', 20], ['TA - N2', 'trabalho', 10], ['Prova - N1', 'prova', 30], ['Prova - N2', 'prova', 30], ['TP (teste de progresso)', 'simulado', 10]] },
  online: { nome: 'online', av: [['Atividade 1', 'exercício', null], ['Atividade 2', 'exercício', null], ['Prova', 'prova', null], ['Simulado / TP', 'simulado', null]] },
  clinica: { nome: 'clínica', av: [['Prova - N1', 'prova', 30], ['Prova - N2', 'prova', 70]], horas: 80 },
};
export const CATS_HORA = ['aula', 'palestra', 'projeto externo', 'atividade', 'outro'];
async function aplicarModelo(m, modelo) {
  const md = MODELOS[modelo]; if (!md) return;
  await criarVarios('avaliacao', md.av.map(([nome, tipo, valor], i) => ({ materia: m.id, nome, tipo, valor, peso: 1, nota: null, data: '', ordem: i + 1, arquivos: [] })));
}
const ordemAv = (a, b) => (D(a).ordem ?? 99) - (D(b).ordem ?? 99) || (D(a).data || '9').localeCompare(D(b).data || '9');
const horasDe = m => todos('hora').filter(h => D(h).materia === m.id);
const somaHoras = hs => hs.reduce((t, h) => t + (num(D(h).horas) || 0), 0);
export function pgNotas(main, id) {
  if (id) return notasDaMateria(main, id);
  cab('Notas e provas', 'clique numa matéria pra ver as notas, provas corrigidas, trabalhos e gabaritos');
  const ordemPer = m => { const n = parseInt(D(m).periodo, 10); return isNaN(n) ? 999 : n; };
  const mats = visiveis('materia').sort((a, b) => ordemPer(b) - ordemPer(a) || porNome(a, b));
  const avs = visiveis('avaliacao');
  main.innerHTML = `
  <div class="acoes-top"><button class="btn" data-a="nova-avaliacao">${IC.mais}Lançar nota ou prova</button></div>
  ${mats.length ? `<div class="grade-notas">${mats.map(m => {
    const c = cursoDe(m), lista = avs.filter(a => D(a).materia === m.id), fin = notaFinal(lista, c);
    const lancadas = lista.filter(a => num(D(a).nota) != null).length;
    return `<a class="nq c-${corDe(c)}" href="#notas/${m.id}">
      <div class="nq-top">${tagCurso(c, { curto: true })}${tagDono(m)}</div>
      <h3>${esc(D(m).nome)}</h3>
      <div class="nq-nota ${fin ? fin.cor : ''}"><b>${fin ? nota1(Math.round(fin.v * 100) / 100) : '—'}</b>${fin && fin.regra === 'soma' && fin.vale ? `<span>de ${nota1(fin.vale)}</span>` : ''}</div>
      <p>${fin ? fin.rot : 'sem nota ainda'}${lista.length ? ` · ${lancadas} de ${lista.length} lançada${lista.length > 1 ? 's' : ''}` : ''}</p>
      ${num(D(m).horasMeta) ? (() => { const h = somaHoras(horasDe(m)), meta = num(D(m).horasMeta); return `<div class="nq-horas"><span>${nota1(h)} de ${nota1(meta)} horas</span><div class="progresso"><i style="width:${Math.min(100, Math.round(h / meta * 100))}%"></i></div></div>`; })() : ''}</a>`;
  }).join('')}</div>` : vazio('cadastre as matérias primeiro (em Materiais de aula).', `<button class="btn" data-a="nova-materia">${IC.mais}Nova matéria</button>`)}`;
}

function notasDaMateria(main, id) {
  const m = pega(id);
  if (!m || m.tipo !== 'materia') { cab('Matéria não encontrada'); main.innerHTML = vazio('essa matéria foi apagada.', '<a class="btn" href="#notas">voltar</a>'); return; }
  const c = cursoDe(m), avs = todos('avaliacao').filter(a => D(a).materia === m.id).sort(ordemAv);
  const fin = notaFinal(avs, c), minimo = num(D(c).aprovacao);
  cab(D(m).nome, [D(c).nome, D(m).periodo, !meu(m) && 'da ' + primeiroNome(m.dono)].filter(Boolean).join(' · '));
  main.innerHTML = `
  <div class="acoes-top">
    <a class="btn branco" href="#notas">${IC.voltar}Todas as matérias</a>
    ${meu(m) ? `<button class="btn" data-a="nova-avaliacao" data-m="${m.id}">${IC.mais}Lançar nota ou prova</button>` : ''}
  </div>
  ${!avs.length && meu(m) ? `<div class="card"><h2>Usar um modelo de avaliações?</h2><p class="desc">cria as avaliações com os valores já certos; depois é só digitar as notas</p><div class="rapidos">${Object.entries(MODELOS).map(([k, md]) => `<button class="btn claro" data-a="aplicar-modelo" data-m="${m.id}" data-v="${k}">${esc(md.nome)} · ${md.av.map(a => a[0].replace(' (teste de progresso)', '') + (a[2] ? ' ' + a[2] : '')).join(', ')}</button>`).join('')}</div></div>` : ''}
  <div class="card sem-pad"><div class="grupo-top"><div><h2>Avaliações</h2><p class="nota">${meu(m) ? 'digite a nota direto na tabela' : avs.length + ' lançamento' + (avs.length === 1 ? '' : 's')}</p></div><div class="media"><span>${fin ? fin.rot : regraDe(c) === 'media' ? 'média' : 'total de pontos'}${minimo != null ? ` · precisa de ${nota1(minimo)}` : ''}</span><b class="pill ${fin ? fin.cor : ''}">${fin ? fin.texto : '—'}</b></div></div>
  ${avs.length ? `<div class="tabela"><table class="t-notas"><thead><tr><th>avaliação</th><th>data</th><th>nota</th><th>arquivos</th><th></th></tr></thead><tbody>
    ${avs.map(a => { const d = D(a); return `<tr><td class="forte">${esc(d.nome || 'avaliação')}<span class="sub">${esc(d.tipo || '')}${regraDe(c) === 'media' && num(d.peso) != null && num(d.peso) !== 1 ? ' · peso ' + nota1(d.peso) : ''}${d.obs ? ' · ' + esc(d.obs) : ''}</span></td>
      <td class="num">${d.data ? dataBR(d.data) : '<span class="nota">—</span>'}</td>
      <td class="num">${meu(a) ? `<span class="nota-ed"><input class="nota-in" data-nota="${a.id}" inputmode="decimal" value="${num(d.nota) == null ? '' : nota1(d.nota)}" placeholder="—" aria-label="nota de ${esc(d.nome || '')}"><span class="nota">/ ${num(d.valor) == null ? `<button class="vale-in" data-a="editar" data-id="${a.id}">definir</button>` : nota1(d.valor)}</span></span>`
        : num(d.nota) == null ? '<span class="nota">a lançar</span>' : `<b class="nota-v">${nota1(d.nota)}</b><span class="nota"> / ${num(d.valor) == null ? '—' : nota1(d.valor)}</span>`}</td>
      <td>${chipsArquivos(d.arquivos) || '<span class="nota">—</span>'}</td>
      <td class="acts">${acoesDono(a)}</td></tr>`; }).join('')}
  </tbody></table></div>` : vazio('nenhuma avaliação nessa matéria ainda.')}</div>
  ${num(D(m).horasMeta) || horasDe(m).length ? cartaoHoras(m) : ''}`;
}
function cartaoHoras(m) {
  const hs = horasDe(m).sort((a, b) => (D(b).data || '').localeCompare(D(a).data || '')), tot = somaHoras(hs), meta = num(D(m).horasMeta);
  const porCat = CATS_HORA.map(c => [c, somaHoras(hs.filter(h => (D(h).categoria || 'outro') === c))]).filter(x => x[1]);
  return `<div class="card sem-pad"><div class="grupo-top"><div><h2>Horas cumpridas</h2><p class="nota">aulas, palestras, projetos externos e atividades${porCat.length ? ' · ' + porCat.map(([c, h]) => `${c}: ${nota1(h)}h`).join(' · ') : ''}</p></div>
    <div class="media"><span>${meta ? (tot >= meta ? 'meta cumprida' : `faltam ${nota1(Math.round((meta - tot) * 100) / 100)}h`) : 'total'}</span><b class="pill ${meta ? (tot >= meta ? 'verde' : 'amarelo') : ''}">${nota1(tot)}${meta ? ' de ' + nota1(meta) : ''}h</b></div>
    ${meu(m) ? `<button class="btn peq" data-a="nova-hora" data-m="${m.id}">${IC.mais}Registrar horas</button>` : ''}</div>
    ${meta ? `<div class="barra-h"><i style="width:${Math.min(100, Math.round(tot / meta * 100))}%"></i></div>` : ''}
    ${hs.length ? `<div class="tabela"><table class="t-notas"><thead><tr><th>o que foi</th><th>data</th><th>horas</th><th>comprovante</th><th></th></tr></thead><tbody>
    ${hs.map(h => { const d = D(h); return `<tr><td class="forte">${esc(d.descricao || d.categoria || 'atividade')}<span class="sub">${esc(d.categoria || '')}</span></td><td class="num">${d.data ? dataBR(d.data) : '—'}</td><td class="num"><b class="nota-v">${nota1(num(d.horas) || 0)}h</b></td><td>${chipsArquivos(d.arquivos, { cat: false }) || '<span class="nota">—</span>'}</td><td class="acts">${acoesDono(h)}</td></tr>`; }).join('')}
    </tbody></table></div>` : vazio('nenhuma hora registrada ainda.')}</div>`;
}
ACOES['aplicar-modelo'] = async b => {
  const m = pega(b.dataset.m), md = MODELOS[b.dataset.v];
  await tentar(b, async () => {
    await aplicarModelo(m, b.dataset.v);
    if (md.horas && !num(D(m).horasMeta)) await atualizar(m, { modelo: b.dataset.v, horasMeta: md.horas }); else await atualizar(m, { modelo: b.dataset.v });
    toast('avaliações criadas. agora é só digitar as notas'); ctx.render();
  });
};
ACOES['nova-hora'] = b => FORMS.hora(null, { materia: b.dataset.m });
FORMS.hora = (id, pre = {}) => {
  const it = pega(id), d = it ? D(it) : { categoria: 'palestra', data: hojeIso(), ...pre };
  modal(`<h3>${it ? 'Editar horas' : 'Registrar horas'}</h3><p class="nota" style="margin:4px 0 16px">${esc(D(pega(d.materia)).nome || '')}</p>
  <form class="form" id="fhr">
    <label class="f">tipo<select name="categoria">${opts(CATS_HORA, d.categoria)}</select></label>
    <label class="f">quantas horas vale<input name="horas" inputmode="decimal" value="${esc(d.horas ?? '')}" required placeholder="ex.: 2 ou 1,5"></label>
    <label class="f tudo">o que foi<input name="descricao" value="${esc(d.descricao || '')}" placeholder="palestra sobre mediação, atendimento no NPJ…"></label>
    <label class="f">data<input type="date" name="data" value="${esc(d.data || '')}"></label>
    <div class="f tudo"><span>comprovante / certificado</span>${campoArquivos(d.arquivos)}</div>
  </form>
  <div class="macts"><button class="btn claro" data-fechar>Cancelar</button><button class="btn" id="sav">Salvar</button></div>`, {
    largura: 560, onOpen: (box, fechar) => {
      const pegarArqs = ligarArquivos(box);
      box.querySelector('#sav').onclick = e => {
        const f = box.querySelector('#fhr'); if (!f.reportValidity()) return;
        const v = valores(f); if (num(v.horas) == null) return toast('coloque as horas em número');
        tentar(e.currentTarget, async aviso => {
          const dados = { ...v, materia: d.materia, horas: num(v.horas), arquivos: await pegarArqs(aviso) };
          it ? await atualizar(it, dados) : await criar('hora', dados);
          fechar(); toast('salvo'); ctx.render();
        });
      };
    },
  });
};
// nota digitada direto na tabela
document.addEventListener('change', async e => {
  const inp = e.target.closest && e.target.closest('[data-nota]'); if (!inp) return;
  const a = pega(inp.dataset.nota); if (!a) return;
  const txt = inp.value.trim(), v = txt === '' ? null : num(txt);
  if (txt !== '' && v == null) { toast('nota inválida'); return; }
  if (v != null && num(D(a).valor) != null && v > num(D(a).valor)) { toast(`essa avaliação vale ${nota1(D(a).valor)}`); inp.focus(); return; }
  await tentar(null, async () => { await atualizar(a, { nota: v }); toast('nota salva'); ctx.render(); });
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-nota]')) { e.preventDefault(); e.target.blur(); } });
ACOES['nova-avaliacao'] = b => FORMS.avaliacao(null, b.dataset.m ? { materia: b.dataset.m } : {});

FORMS.avaliacao = (id, pre = {}) => {
  const it = pega(id), d = it ? D(it) : { valor: null, peso: 1, tipo: 'prova', ...pre };
  if (!minhasMaterias().length) { toast('cadastre uma matéria primeiro'); return FORMS.materia(null); }
  modal(`<h3>${it ? 'Editar' : 'Lançar'} nota ou prova</h3><p class="nota" style="margin:4px 0 16px">anexe a prova corrigida, o gabarito e o trabalho pra ficar tudo guardado</p>
  <form class="form" id="fav">
    <label class="f tudo">matéria${selMateria('materia', d.materia)}</label>
    <label class="f">avaliação<input name="nome" value="${esc(d.nome || '')}" placeholder="AV1, AP2, trabalho final…" required></label>
    <label class="f">tipo<select name="tipo">${opts(TIPOS_AV, d.tipo)}</select></label>
    <label class="f">data<input type="date" name="data" value="${esc(d.data || '')}"></label>
    <div class="f tres"><label class="f">nota<input name="nota" inputmode="decimal" value="${esc(d.nota ?? '')}" placeholder="—"></label><label class="f">vale (pontos)<input name="valor" inputmode="decimal" value="${esc(d.valor ?? '')}" placeholder="ex.: 30"></label><label class="f">peso <small>(só na média)</small><input name="peso" inputmode="decimal" value="${esc(d.peso ?? 1)}"></label></div>
    <label class="f tudo">observação<input name="obs" value="${esc(d.obs || '')}" placeholder="opcional"></label>
    <div class="f tudo"><span>arquivos</span>${campoArquivos(d.arquivos, CATS_AV)}</div>
  </form>
  <div class="macts"><button class="btn claro" data-fechar>Cancelar</button><button class="btn" id="sav">Salvar</button></div>`, {
    largura: 620, onOpen: (box, fechar) => {
      const pegarArqs = ligarArquivos(box);
      box.querySelector('#sav').onclick = e => {
        const f = box.querySelector('#fav'); if (!f.reportValidity()) return;
        tentar(e.currentTarget, async aviso => {
          const v = valores(f);
          const dados = { materia: v.materia, nome: v.nome, tipo: v.tipo, data: v.data, nota: num(v.nota), valor: num(v.valor), peso: num(v.peso) ?? 1, obs: v.obs };
          dados.arquivos = await pegarArqs(aviso);
          it ? await atualizar(it, dados) : await criar('avaliacao', dados);
          fechar(); toast('salvo'); ctx.render();
        });
      };
    },
  });
};

/* =====================================================================
   MATERIAIS DE AULA (lista de matérias por período)
   ===================================================================== */
let periodoSel = '';
const ordemPeriodo = p => { const n = parseInt(p, 10); return isNaN(n) ? 999 : n; };
export const PERIODOS = [...Array.from({ length: 10 }, (_, i) => `${i + 1}º período`), ...Array.from({ length: 6 }, (_, i) => `módulo ${i + 1}`), 'básico', 'específicas'];

export function pgMateriais(main) {
  cab('Materiais de aula', 'slides, resumos, anotações, doutrina, jurisprudência e leis — por período e matéria');
  const mats = visiveis('materia');
  const periodos = [...new Set(mats.map(m => D(m).periodo || 'sem período'))].sort((a, b) => ordemPeriodo(a) - ordemPeriodo(b) || a.localeCompare(b));
  if (periodoSel && !periodos.includes(periodoSel)) periodoSel = '';
  const lista = mats.filter(m => !periodoSel || (D(m).periodo || 'sem período') === periodoSel).sort((a, b) => ordemPeriodo(D(a).periodo) - ordemPeriodo(D(b).periodo) || porNome(a, b));
  const extrasGerais = visiveis('extra').filter(x => !D(x).materia);
  const contar = (tipo, m) => todos(tipo).filter(x => D(x).materia === m.id).length;

  main.innerHTML = `
  <div class="acoes-top">
    <button class="btn" data-a="nova-materia">${IC.mais}Nova matéria</button>
    ${periodos.length > 1 ? `<div class="base">${['', ...periodos].map(p => `<button data-a="periodo" data-v="${esc(p)}" class="${p === periodoSel ? 'on' : ''}">${p ? esc(p) : 'todos os períodos'}</button>`).join('')}</div>` : ''}
  </div>
  ${lista.length ? `<div class="grade-mat">${lista.map(m => {
    const c = cursoDe(m), r = todos('resumo').find(x => D(x).materia === m.id), nAulas = r ? (D(r).aulas || []).length : 0;
    return `<a class="mat c-${corDe(c)}" href="#materia/${m.id}">
      <div class="mat-top">${tagCurso(c, { curto: true })}${tagDono(m)}</div>
      <h3>${esc(D(m).nome)}</h3><p>${esc([D(m).periodo, D(m).professor].filter(Boolean).join(' · ') || ' ')}</p>
      <div class="mat-n"><span><b>${contar('material', m)}</b> materiais</span><span><b>${nAulas}</b> aulas no resumo</span><span><b>${todos('anotacao').filter(x => gemeas(m).some(g => g.id === D(x).materia)).length}</b> anotações</span></div></a>`;
  }).join('')}</div>` : vazio(mats.length ? 'nenhuma matéria nesse período.' : 'nenhuma matéria cadastrada ainda.', mats.length ? '' : `<button class="btn" data-a="nova-materia">${IC.mais}Nova matéria</button>`)}
  <div class="card" style="margin-top:14px"><div class="card-top"><div><h2>Doutrina, jurisprudência e leis · geral do curso</h2><p class="nota">o que serve pra várias matérias. cada matéria também tem o seu espaço.</p></div><button class="btn claro peq" data-a="novo-extra">${IC.mais}Adicionar</button></div>
    ${listaExtras(extrasGerais, true)}
  </div>`;
}
ACOES['periodo'] = b => { periodoSel = b.dataset.v; ctx.render(); };
ACOES['nova-materia'] = () => FORMS.materia(null);
ACOES['novo-extra'] = b => FORMS.extra(null, b.dataset.materia ? { materia: b.dataset.materia } : {});

FORMS.materia = (id, pre = {}) => {
  const it = pega(id), d = it ? D(it) : { ...pre };
  if (!meusCursos().length) { toast('cadastre um curso primeiro'); return FORMS.curso(null); }
  const cursoP = d.curso || (ST.filtro.curso && meu(pega(ST.filtro.curso)) ? ST.filtro.curso : '');
  modal(`<h3>${it ? 'Editar' : 'Nova'} matéria</h3>
  <form class="form" id="fm" style="margin-top:16px">
    <label class="f tudo">curso${selCurso('curso', cursoP)}</label>
    <label class="f tudo">nome da matéria<input name="nome" value="${esc(d.nome || '')}" required placeholder="Direito Penal II"></label>
    <label class="f">período / módulo<input name="periodo" list="lperiodos" value="${esc(d.periodo || (cursoP ? D(pega(cursoP)).periodo || '' : ''))}" placeholder="5º período"><datalist id="lperiodos">${PERIODOS.map(p => `<option value="${p}">`).join('')}</datalist></label>
    <label class="f">professor(a)<input name="professor" value="${esc(d.professor || '')}"></label>
    <label class="f">sala ou link da aula<input name="sala" value="${esc(d.sala || '')}"></label>
    <label class="f">limite de faltas<input name="faltasMax" inputmode="numeric" value="${esc(d.faltasMax ?? '')}" placeholder="opcional"></label>
    ${it ? '' : `<label class="f">tipo de matéria (avaliações)<select name="modelo">${opts([['presencial', 'presencial · TA N1, TA N2, Provas, TP'], ['online', 'online · Atividades, Prova, Simulado'], ['clinica', 'clínica · Prova N1 30, N2 70 + horas'], ['', 'nenhum (eu cadastro)']], pre.modelo ?? 'presencial')}</select></label>`}
    <label class="f">horas a cumprir <small>(clínica)</small><input name="horasMeta" inputmode="decimal" value="${esc(d.horasMeta ?? '')}" placeholder="opcional"></label>
  </form>
  <div class="macts"><button class="btn claro" data-fechar>Cancelar</button><button class="btn" id="sav">Salvar</button></div>`, {
    onOpen: (box, fechar) => {
      const sm = box.querySelector('[name=modelo]'), hm = box.querySelector('[name=horasMeta]');
      if (sm) sm.onchange = () => { if (sm.value === 'clinica' && !hm.value) hm.value = MODELOS.clinica.horas; };
      box.querySelector('[name=curso]').onchange = e => { const p = box.querySelector('[name=periodo]'); if (!p.value && e.target.value) p.value = D(pega(e.target.value)).periodo || ''; };
      box.querySelector('#sav').onclick = e => {
        const f = box.querySelector('#fm'); if (!f.reportValidity()) return;
        tentar(e.currentTarget, async () => {
          const v = valores(f); const dados = { ...v, faltasMax: num(v.faltasMax), horasMeta: num(v.horasMeta) };
          if (it) delete dados.modelo;
          const novo = it ? await atualizar(it, dados) : await criar('materia', dados);
          if (!it && v.modelo) await aplicarModelo(novo, v.modelo);
          fechar(); toast('salvo');
          if (!it && pre.voltar) pre.voltar(novo); else ctx.render();
        });
      };
    },
  });
};

/* =====================================================================
   PÁGINA DA MATÉRIA
   ===================================================================== */
const ABAS = [['materiais', 'Materiais'], ['resumo', 'Resumo das aulas'], ['anotacoes', 'Anotações'], ['extras', 'Doutrina, jurisprudência e leis']];
const TIPOS_MAT = ['slides', 'apostila', 'resumo', 'exercícios', 'gravação', 'texto', 'outro'];
export const CATS_EXTRA = ['doutrina', 'jurisprudência', 'lei', 'súmula', 'artigo', 'vídeo', 'outro'];

export function pgMateria(main, id, aba = 'materiais') {
  const m = pega(id);
  if (!m || m.tipo !== 'materia') { cab('Matéria não encontrada'); main.innerHTML = vazio('essa matéria foi apagada.', '<a class="btn" href="#materiais">voltar pros materiais</a>'); return; }
  const c = cursoDe(m), gem = gemeas(m);
  const ids = new Set((ST.filtro.pessoa === 'todas' ? gem : [m]).map(x => x.id));
  const idsG = new Set(gem.map(x => x.id));
  cab(D(m).nome, [D(c).nome, D(m).periodo, D(m).professor && 'prof. ' + D(m).professor, !meu(m) && 'da ' + primeiroNome(m.dono)].filter(Boolean).join(' · '));
  const n = {
    materiais: todos('material').filter(x => ids.has(D(x).materia)).length,
    resumo: (D(todos('resumo').find(x => D(x).materia === m.id)).aulas || []).length,
    anotacoes: todos('anotacao').filter(x => idsG.has(D(x).materia)).length,
    extras: todos('extra').filter(x => ids.has(D(x).materia)).length,
  };
  main.innerHTML = `
  <div class="acoes-top">
    <a class="btn branco" href="#materiais">${IC.voltar}Todas as matérias</a>
    <div class="base abas">${ABAS.map(([k, t]) => `<a href="#materia/${m.id}/${k}" class="${k === aba ? 'on' : ''}">${t}${n[k] ? `<small>${n[k]}</small>` : ''}</a>`).join('')}</div>
    ${meu(m) ? `<button class="btn claro peq" data-a="editar" data-id="${m.id}" style="margin-left:auto">${IC.editar}Editar matéria</button>` : ''}
  </div>
  <div id="aba"></div>`;
  const alvo = main.querySelector('#aba');
  if (aba === 'resumo') return abaResumo(alvo, m);
  if (aba === 'anotacoes') return abaAnotacoes(alvo, m, idsG);
  if (aba === 'extras') {
    alvo.innerHTML = `<div class="card"><div class="card-top"><div><h2>Doutrina, jurisprudência e leis</h2><p class="nota">livros, PDFs, links, súmulas e artigos de lei dessa matéria</p></div><button class="btn peq" data-a="novo-extra" data-materia="${m.id}">${IC.mais}Adicionar</button></div>${listaExtras(todos('extra').filter(x => ids.has(D(x).materia)))}</div>`;
    return;
  }
  // materiais
  const mats = todos('material').filter(x => ids.has(D(x).materia)).sort((a, b) => (num(D(a).aula) ?? 999) - (num(D(b).aula) ?? 999) || (D(a).data || '').localeCompare(D(b).data || ''));
  alvo.innerHTML = `<div class="card sem-pad"><div class="grupo-top"><div><h2>Materiais da aula</h2><p class="nota">slides, apostilas e os resumos em arquivo</p></div><button class="btn peq" data-a="novo-material" data-materia="${m.id}">${IC.mais}Adicionar material</button></div>
  ${mats.length ? `<div class="linhas">${mats.map(x => { const d = D(x); return `<div class="linha-item">
    <span class="pill ${d.tipo === 'slides' ? 'azul' : d.tipo === 'resumo' ? 'verde' : d.tipo === 'exercícios' ? 'amarelo' : ''}">${esc(d.tipo || 'material')}</span>
    <div class="li-txt"><b>${esc(d.titulo || 'material')}</b><small>${[d.aula && 'aula ' + d.aula, d.data && dataBR(d.data)].filter(Boolean).join(' · ')}${tagDono(x)}</small>
     ${d.obs ? `<p class="obs">${esc(d.obs)}</p>` : ''}${chipsArquivos(d.arquivos, { cat: false })}${d.link ? `<a class="arq" href="${esc(d.link)}" target="_blank" rel="noopener">${IC.link}<span>${esc(d.link.replace(/^https?:\/\//, '').slice(0, 48))}</span></a>` : ''}</div>
    ${acoesDono(x)}</div>`; }).join('')}</div>` : vazio('nenhum material ainda.')}</div>`;
}
ACOES['novo-material'] = b => FORMS.material(null, { materia: b.dataset.materia });

FORMS.material = (id, pre = {}) => {
  const it = pega(id), d = it ? D(it) : { tipo: 'slides', ...pre };
  let mat = d.materia;
  if (mat && !meu(pega(mat))) { const minha = gemeas(pega(mat)).find(meu); mat = minha ? minha.id : ''; }
  const prox = mat ? Math.max(0, ...todos('material').filter(x => D(x).materia === mat).map(x => num(D(x).aula) || 0)) + 1 : '';
  modal(`<h3>${it ? 'Editar' : 'Adicionar'} material</h3>
  <form class="form" id="fmt" style="margin-top:16px">
    <label class="f tudo">matéria${selMateria('materia', mat)}</label>
    <label class="f tudo">título<input name="titulo" value="${esc(d.titulo || '')}" required placeholder="Teoria do crime — slides"></label>
    <label class="f">tipo<select name="tipo">${opts(TIPOS_MAT, d.tipo)}</select></label>
    <div class="f duas-c"><label class="f">aula nº<input name="aula" inputmode="numeric" value="${esc(d.aula ?? (it ? '' : prox))}"></label><label class="f">data<input type="date" name="data" value="${esc(d.data || '')}"></label></div>
    <label class="f tudo">link (opcional)<input name="link" type="url" value="${esc(d.link || '')}" placeholder="https://…"></label>
    <label class="f tudo">observação<input name="obs" value="${esc(d.obs || '')}"></label>
    <div class="f tudo"><span>arquivos</span>${campoArquivos(d.arquivos)}</div>
  </form>
  <div class="macts"><button class="btn claro" data-fechar>Cancelar</button><button class="btn" id="sav">Salvar</button></div>`, {
    largura: 600, onOpen: (box, fechar) => {
      const pegarArqs = ligarArquivos(box);
      box.querySelector('#sav').onclick = e => {
        const f = box.querySelector('#fmt'); if (!f.reportValidity()) return;
        tentar(e.currentTarget, async aviso => {
          const v = valores(f);
          const dados = { ...v, aula: num(v.aula), arquivos: await pegarArqs(aviso) };
          it ? await atualizar(it, dados) : await criar('material', dados);
          fechar(); toast('salvo'); ctx.render();
        });
      };
    },
  });
};

/* ---------- doutrina, jurisprudência, leis ---------- */
function listaExtras(lista, mostrarMateria = false) {
  if (!lista.length) return '<p class="nota">nada aqui ainda.</p>';
  const grupos = CATS_EXTRA.map(cat => ({ cat, itens: lista.filter(x => (D(x).categoria || 'outro') === cat) })).filter(g => g.itens.length);
  return grupos.map(g => `<div class="ex-grupo"><h4>${esc(g.cat)}</h4>${g.itens.sort(porNome).map(x => { const d = D(x), c = cursoDe(x); return `<div class="linha-item">
    <div class="li-txt"><b>${esc(d.titulo)}</b><small>${[d.autor, d.ref].filter(Boolean).map(esc).join(' · ')}${mostrarMateria && c && !ST.filtro.curso ? ' ' + tagCurso(c, { curto: true }) : ''}${tagDono(x)}</small>
    ${d.obs ? `<p class="obs">${esc(d.obs)}</p>` : ''}${chipsArquivos(d.arquivos, { cat: false })}${d.link ? `<a class="arq" href="${esc(d.link)}" target="_blank" rel="noopener">${IC.link}<span>${esc(d.link.replace(/^https?:\/\//, '').slice(0, 48))}</span></a>` : ''}</div>${acoesDono(x)}</div>`; }).join('')}</div>`).join('');
}
FORMS.extra = (id, pre = {}) => {
  const it = pega(id), d = it ? D(it) : { categoria: 'doutrina', ...pre };
  let alvo = d.materia || (d.curso ? 'c:' + d.curso : '');
  if (d.materia && !meu(pega(d.materia))) { const minha = gemeas(pega(d.materia)).find(meu); alvo = minha ? minha.id : ''; }
  modal(`<h3>${it ? 'Editar' : 'Adicionar'} doutrina, jurisprudência ou lei</h3>
  <form class="form" id="fx" style="margin-top:16px">
    <label class="f tudo">onde guardar${selMateria('alvo', alvo, { soCurso: true, vazio: 'escolha a matéria ou o curso' })}</label>
    <label class="f">categoria<select name="categoria">${opts(CATS_EXTRA, d.categoria)}</select></label>
    <label class="f">título<input name="titulo" value="${esc(d.titulo || '')}" required placeholder="Código Penal comentado"></label>
    <label class="f">autor / tribunal<input name="autor" value="${esc(d.autor || '')}" placeholder="Rogério Greco · STF"></label>
    <label class="f">referência<input name="ref" value="${esc(d.ref || '')}" placeholder="art. 121 · Súmula 231 · HC 123.456"></label>
    <label class="f tudo">link<input name="link" type="url" value="${esc(d.link || '')}" placeholder="https://…"></label>
    <label class="f tudo">observação<input name="obs" value="${esc(d.obs || '')}"></label>
    <div class="f tudo"><span>arquivos</span>${campoArquivos(d.arquivos)}</div>
  </form>
  <div class="macts"><button class="btn claro" data-fechar>Cancelar</button><button class="btn" id="sav">Salvar</button></div>`, {
    largura: 600, onOpen: (box, fechar) => {
      const pegarArqs = ligarArquivos(box);
      box.querySelector('#sav').onclick = e => {
        const f = box.querySelector('#fx'); if (!f.reportValidity()) return;
        tentar(e.currentTarget, async aviso => {
          const v = valores(f), a = v.alvo; delete v.alvo;
          const dados = { ...v, materia: a.startsWith('c:') ? '' : a, curso: a.startsWith('c:') ? a.slice(2) : D(pega(a)).curso, arquivos: await pegarArqs(aviso) };
          it ? await atualizar(it, dados) : await criar('extra', dados);
          fechar(); toast('salvo'); ctx.render();
        });
      };
    },
  });
};

/* ---------- resumo das aulas (um documento que vai crescendo) ---------- */
const resumoDe = (m, dono = ST.eu) => todos('resumo').find(x => D(x).materia === m.id && x.dono === dono)
  || (dono === ST.eu ? null : todos('resumo').find(x => gemeas(m).some(g => g.id === D(x).materia) && x.dono === dono));
let resumoVendo = {};

function abaResumo(alvo, m) {
  const meuRes = meu(m) ? todos('resumo').find(x => D(x).materia === m.id && meu(x)) : null;
  const deTodas = todos('resumo').filter(x => gemeas(m).some(g => g.id === D(x).materia) && (D(x).aulas || []).length);
  const donos = [...new Set([...(meu(m) ? [ST.eu] : []), ...deTodas.map(x => x.dono)])];
  let quem = resumoVendo[m.id] && donos.includes(resumoVendo[m.id]) ? resumoVendo[m.id] : donos[0];
  const r = quem === ST.eu ? meuRes : deTodas.find(x => x.dono === quem);
  const aulas = [...(D(r).aulas || [])].sort((a, b) => (num(a.n) ?? 0) - (num(b.n) ?? 0));
  const podeEditar = quem === ST.eu && meu(m);
  alvo.innerHTML = `
  <div class="card resumo-top">
    <div><h2>Resumo das aulas</h2><p class="nota">um documento só por matéria: cada aula nova entra no fim, continuando o que já existe.</p></div>
    <div class="ferr-l">
      ${donos.length > 1 ? `<div class="base">${donos.map(d => `<button data-a="resumo-de" data-m="${m.id}" data-v="${d}" class="${d === quem ? 'on' : ''}">${d === ST.eu ? 'meu resumo' : 'da ' + esc(primeiroNome(d))}</button>`).join('')}</div>` : ''}
      ${podeEditar ? `<button class="btn" data-a="nova-aula" data-m="${m.id}">${IC.mais}Aula nova</button>` : ''}
      ${aulas.length ? `<button class="btn claro" data-a="pedir-claude" data-m="${m.id}" data-r="${r ? r.id : ''}" title="copia o resumo atual + o pedido pra colar no Claude junto com a aula nova">${IC.claude}Pedir próxima aula ao Claude</button>
      <button class="btn claro" data-a="pdf-resumo" data-r="${r.id}">${IC.baixar}PDF</button>` : ''}
    </div>
  </div>
  ${!meu(m) && !deTodas.length ? vazio('essa matéria é da ' + esc(primeiroNome(m.dono)) + ' e ainda não tem resumo.') : aulas.length ? `<div class="doc">${aulas.map(a => `<section class="aula" id="aula-${a.id}">
    <div class="aula-top"><div><span class="aula-n">aula ${esc(a.n ?? '')}</span>${a.data ? `<span class="nota"> · ${dataBR(a.data)}</span>` : ''}<h3>${esc(a.titulo || '')}</h3></div>
    ${podeEditar ? `<div class="mini-acts"><button class="ib" data-a="editar-aula" data-m="${m.id}" data-aula="${a.id}" title="editar">${IC.editar}</button><button class="ib perigo" data-a="apagar-aula" data-r="${r.id}" data-aula="${a.id}" title="apagar">${IC.lixo}</button></div>` : ''}</div>
    <div class="rt-ver">${limpar(a.html)}</div></section>`).join('')}</div>` : vazio('nenhuma aula resumida ainda.', podeEditar ? `<button class="btn" data-a="nova-aula" data-m="${m.id}">${IC.mais}Resumir a primeira aula</button>` : '')}
  ${podeEditar ? `<div class="card dica"><b>${IC.claude} Como pedir os resumos ao Claude</b><p>Primeira aula: mande o material normalmente e cole a resposta em <b>Aula nova</b>. Da segunda em diante, clique em <b>Pedir próxima aula ao Claude</b> — isso copia o resumo que já existe e o pedido. Cole no Claude, anexe a aula nova, e ele devolve só a parte nova, continuando o mesmo documento. Depois é só colar em <b>Aula nova</b>.</p></div>` : ''}`;
}
ACOES['resumo-de'] = b => { resumoVendo[b.dataset.m] = b.dataset.v; ctx.render(); };
ACOES['nova-aula'] = b => formAula(pega(b.dataset.m), null);
ACOES['editar-aula'] = b => formAula(pega(b.dataset.m), b.dataset.aula);
ACOES['apagar-aula'] = async b => {
  if (!ctx.conf2(b)) return;
  const r = pega(b.dataset.r);
  await tentar(null, async () => { await atualizar(r, { aulas: (D(r).aulas || []).filter(a => a.id !== b.dataset.aula) }); toast('aula tirada do resumo'); ctx.render(); });
};

function formAula(m, aulaId) {
  let r = resumoDe(m);
  const aulas = D(r).aulas || [], a = aulas.find(x => x.id === aulaId) || {};
  const prox = Math.max(0, ...aulas.map(x => num(x.n) || 0)) + 1;
  modal(`<h3>${aulaId ? 'Editar aula do resumo' : 'Aula nova no resumo'}</h3><p class="nota" style="margin:4px 0 16px">${esc(D(m).nome)} · cole aqui o resumo que o Claude mandar (negrito, títulos e listas vêm junto)</p>
  <form class="form" id="fa">
    <div class="f duas-c"><label class="f">aula nº<input name="n" inputmode="numeric" value="${esc(a.n ?? prox)}" required></label><label class="f">data<input type="date" name="data" value="${esc(a.data || '')}"></label></div>
    <label class="f">tema da aula<input name="titulo" value="${esc(a.titulo || '')}" placeholder="Teoria do crime"></label>
    <div class="f tudo"><span>resumo</span>${editor('ed-aula', a.html || '', { ph: 'cole ou escreva o resumo dessa aula…', alto: true })}</div>
  </form>
  <div class="macts"><button class="btn claro" data-fechar>Cancelar</button><button class="btn" id="sav">Salvar no resumo</button></div>`, {
    largura: 760, onOpen: (box, fechar) => {
      box.querySelector('#sav').onclick = e => {
        const f = box.querySelector('#fa'); if (!f.reportValidity()) return;
        const html = valorEditor('ed-aula'); if (vazioHtml(html)) return toast('o resumo está vazio');
        tentar(e.currentTarget, async () => {
          const v = valores(f), nova = { id: a.id || Math.random().toString(36).slice(2, 10), n: num(v.n), data: v.data, titulo: v.titulo, html };
          r = resumoDe(m);
          if (r) await atualizar(r, { aulas: [...(D(r).aulas || []).filter(x => x.id !== nova.id), nova] });
          else await criar('resumo', { materia: m.id, aulas: [nova] });
          fechar(); toast(aulaId ? 'aula atualizada' : `aula ${nova.n} entrou no resumo`); ctx.render();
          setTimeout(() => document.getElementById('aula-' + nova.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
        });
      };
    },
  });
}

ACOES['pedir-claude'] = async b => {
  const m = pega(b.dataset.m), r = pega(b.dataset.r), c = cursoDe(m);
  const aulas = [...(D(r).aulas || [])].sort((a, b) => (num(a.n) ?? 0) - (num(b.n) ?? 0));
  const prox = Math.max(0, ...aulas.map(x => num(x.n) || 0)) + 1;
  const txt = `RESUMO CONTÍNUO — ${D(m).nome}${c ? ` (${D(c).nome}${D(m).periodo ? ', ' + D(m).periodo : ''})` : ''}

Esse é o resumo que já existe dessa matéria (aulas ${aulas.map(a => a.n).join(', ')}). Estou te mandando a aula ${prox}.
Escreva SÓ a parte da aula ${prox}, no mesmo formato e estilo do resumo abaixo, como continuação do mesmo documento: sem repetir o que já foi explicado (se a aula retomar um assunto, apenas complemente e diga que é complemento da aula X). Cite os artigos de lei no texto e termine com a lista dos artigos citados nessa aula. Comece com "Aula ${prox} — " e o tema.

===== RESUMO ATUAL =====
${aulas.map(a => `Aula ${a.n}${a.titulo ? ' — ' + a.titulo : ''}${a.data ? ' (' + dataBR(a.data) + ')' : ''}\n${textoPuro(a.html)}`).join('\n\n')}
===== FIM DO RESUMO =====`;
  const ok = await copiar(txt);
  modal(`<h3>${ok ? 'Pedido copiado' : 'Copie o pedido'}</h3>
  <ol class="passos"><li>Abra o Claude (de preferência no projeto da faculdade).</li><li>Cole o que foi copiado e <b>anexe a aula ${prox}</b> (slides, PDF, áudio transcrito…).</li><li>Quando ele responder, volte aqui e clique em <b>Aula nova</b> pra colar.</li></ol>
  ${ok ? '' : `<textarea class="campo" style="height:200px;margin-top:12px" readonly>${esc(txt)}</textarea>`}
  <div class="macts"><button class="btn claro" data-fechar>Fechar</button><button class="btn" data-fechar data-a="nova-aula" data-m="${m.id}">Já tenho a resposta</button></div>`);
};

// PDF preto e branco, com a lista de artigos citados no fim
export function artigosCitados(textos) {
  const rx = /\b[Aa]rt(?:igo)?s?\.?\s*(\d{1,4}(?:\.\d{3})?)(?:[º°]|o\b)?(?:-([A-Z])\b)?(?:[^.;\n]{0,24}?\s(?:d[oa]s?|n[oa]s?)\s+((?:Lei\s+(?:n[º°.]?\s*)?[\d.]+\/\d{2,4})|(?:Decreto(?:-Lei)?\s+(?:n[º°.]?\s*)?[\d.]+\/\d{2,4})|CF(?:\/88)?|CPP|CPC|CP|CC|CLT|CTN|CDC|ECA|LEP|LINDB|CTB|Constituição(?: Federal)?|Código (?:Penal|Civil|de Processo (?:Penal|Civil)|Tributário Nacional|de Defesa do Consumidor)))?/g;
  const curta = l => l.replace(/^Constituição(?: Federal)?$/, 'CF').replace(/^CF\/88$/, 'CF').replace('Código de Processo Penal', 'CPP').replace('Código de Processo Civil', 'CPC').replace('Código Penal', 'CP').replace('Código Civil', 'CC').replace('Código Tributário Nacional', 'CTN').replace('Código de Defesa do Consumidor', 'CDC');
  const achados = new Map();
  for (const texto of textos) {
    let lei = '', fimLei = -999; // artigo sem lei logo depois de um com lei (até 60 letras): usa a mesma
    for (const m of texto.matchAll(rx)) {
      const l = m[3] ? curta(m[3]) : (m.index - fimLei <= 60 ? lei : '');
      if (m[3]) { lei = l; fimLei = m.index + m[0].length; }
      const nArt = m[1] + (m[2] ? '-' + m[2] : '');
      const k = `${l}|${nArt}`;
      if (!achados.has(k)) achados.set(k, { lei: l, n: nArt });
    }
  }
  return [...achados.values()].sort((a, b) => (a.lei || 'zz').localeCompare(b.lei || 'zz') || parseInt(a.n.replace('.', '')) - parseInt(b.n.replace('.', '')));
}
ACOES['pdf-resumo'] = b => {
  const r = pega(b.dataset.r), m = materiaDe(r) || pega(D(r).materia), c = cursoDe(m);
  const aulas = [...(D(r).aulas || [])].sort((a, b) => (num(a.n) ?? 0) - (num(b.n) ?? 0));
  const arts = artigosCitados(aulas.map(a => textoPuro(a.html)));
  const porLei = {};
  arts.forEach(a => { (porLei[a.lei || 'sem lei indicada'] ||= []).push(a.n); });
  imprimir(`Resumo · ${D(m).nome}`, `${[D(c).nome, D(m).periodo, D(m).professor && 'prof. ' + D(m).professor, 'resumo de ' + primeiroNome(r.dono)].filter(Boolean).join(' · ')}`,
    aulas.map(a => `<section><h2>Aula ${esc(a.n ?? '')}${a.titulo ? ' — ' + esc(a.titulo) : ''}</h2>${a.data ? `<p class="dt">${dataBR(a.data)}</p>` : ''}${limpar(a.html)}</section>`).join('')
    + (arts.length ? `<section class="arts"><h2>Artigos citados</h2>${Object.entries(porLei).map(([l, ns]) => `<p><b>${esc(l)}:</b> ${ns.map(n => 'art. ' + esc(n)).join('; ')}</p>`).join('')}</section>` : ''));
};
export function imprimir(titulo, sub, corpo) {
  const w = window.open('', '_blank');
  if (!w) return toast('o navegador bloqueou a janela. libere pop-ups pra esse site.');
  w.document.write(`<!DOCTYPE html><html lang="pt-br"><head><meta charset="utf-8"><title>${esc(titulo)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;600;700&display=swap" rel="stylesheet">
  <style>@page{margin:18mm 16mm}*{box-sizing:border-box}body{font-family:Figtree,Arial,sans-serif;color:#000;font-size:11.5pt;line-height:1.55;margin:0 auto;max-width:760px;padding:24px}
  header{border-bottom:2px solid #000;padding-bottom:10px;margin-bottom:18px}h1{font-size:20pt;margin:0;letter-spacing:-.01em}header p{margin:4px 0 0;color:#444;font-size:10pt}
  section{margin-bottom:18px;page-break-inside:auto}h2{font-size:13.5pt;margin:20px 0 4px;border-bottom:1px solid #bbb;padding-bottom:3px}h3{font-size:12pt;margin:12px 0 4px}h4{font-size:11.5pt;margin:10px 0 2px}
  .dt{color:#555;font-size:9.5pt;margin:0 0 6px}ul,ol{padding-left:22px;margin:4px 0}li{margin:2px 0}blockquote{border-left:3px solid #000;margin:8px 0;padding:2px 12px}
  .arts{border-top:2px solid #000;padding-top:6px;margin-top:26px}.arts p{margin:4px 0}
  @media print{body{padding:0}}</style></head><body><header><h1>${esc(titulo)}</h1><p>${esc(sub)}</p></header>${corpo}
  <script>document.fonts.ready.then(()=>setTimeout(()=>print(),300))<\/script></body></html>`);
  w.document.close();
}

/* ---------- anotações (as duas veem, cada uma edita a sua) ---------- */
function abaAnotacoes(alvo, m, idsG) {
  const notas = todos('anotacao').filter(x => idsG.has(D(x).materia)).sort((a, b) => (b.atualizado_em || '').localeCompare(a.atualizado_em || ''));
  const minhas = notas.filter(meu), delas = notas.filter(x => !meu(x));
  const bloco = (lista, titulo) => `<div class="notas-col"><h4>${titulo}<small>${lista.length}</small></h4>${lista.length ? lista.map(x => `<article class="anot ${meu(x) ? 'minha' : ''}">
    <div class="anot-top"><div><b>${esc(D(x).titulo || 'anotação')}</b><small>${esc(primeiroNome(x.dono))} · ${quando(x.atualizado_em || x.criado_em)}</small></div>${acoesDono(x)}</div>
    <div class="rt-ver">${limpar(D(x).html)}</div></article>`).join('') : '<p class="nota">nenhuma anotação.</p>'}</div>`;
  alvo.innerHTML = `<div class="card resumo-top"><div><h2>Anotações</h2><p class="nota">as duas leem tudo; cada uma só edita as próprias. anotações da mesma matéria (mesmo nome) aparecem juntas.</p></div>
    <button class="btn" data-a="nova-anotacao" data-m="${m.id}">${IC.mais}Nova anotação</button></div>
  <div class="notas-grid">${bloco(minhas, 'Minhas')}${ST.membros.length > 1 ? bloco(delas, ST.membros.filter(x => x.usuario !== ST.eu).map(x => 'Da ' + esc(primeiroNome(x.usuario))).join(' e ')) : ''}</div>`;
}
ACOES['nova-anotacao'] = b => FORMS.anotacao(null, { materia: b.dataset.m });
FORMS.anotacao = (id, pre = {}) => {
  const it = pega(id), d = it ? D(it) : { ...pre };
  modal(`<h3>${it ? 'Editar' : 'Nova'} anotação</h3><p class="nota" style="margin:4px 0 16px">${esc(D(pega(d.materia)).nome || '')}</p>
  <form class="form" id="fn"><label class="f tudo">título<input name="titulo" value="${esc(d.titulo || '')}" placeholder="aula de hoje, dúvidas, dica da professora…"></label>
  <div class="f tudo"><span>anotação</span>${editor('ed-anot', d.html || '', { alto: true })}</div></form>
  <div class="macts"><button class="btn claro" data-fechar>Cancelar</button><button class="btn" id="sav">Salvar</button></div>`, {
    largura: 700, onOpen: (box, fechar) => {
      setTimeout(() => box.querySelector(it ? '#ed-anot' : '[name=titulo]').focus(), 50);
      box.querySelector('#sav').onclick = e => {
        const html = valorEditor('ed-anot'); if (vazioHtml(html)) return toast('a anotação está vazia');
        tentar(e.currentTarget, async () => {
          const dados = { materia: d.materia, titulo: valores(box.querySelector('#fn')).titulo, html };
          it ? await atualizar(it, dados) : await criar('anotacao', dados);
          fechar(); toast('salvo'); ctx.render();
        });
      };
    },
  });
};
