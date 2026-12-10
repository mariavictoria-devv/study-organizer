// Horários, cronograma de estudos, faltas e presenças, calendário, mural e cursos.
import { esc, num, toast, copiar, modal, conf2, baixar, hojeIso, somaDias, deIso, iso, dataBR, dataCurta, dataLonga, diaSemana, inicioSemana, DIAS, DIAS_C, MESES, quando, semAcento } from './comum.js';
import { editor, valorEditor, limpar, textoPuro, vazioHtml } from './editor.js';
import { ST, D, pega, meu, todos, visiveis, cursosVisiveis, cursoDe, materiaDe, primeiroNome, criar, criarVarios, atualizar, apagar, apagarVarios, porNome, meusCursos, minhasMaterias, mudarMeuNome, gemeas } from './dados.js';
import { IC, ctx, FORMS, ACOES, CORES, corDe, tagCurso, tagDono, opts, selMateria, selCurso, lerMateriaOuCurso, chipsArquivos, valores, tentar, vazio, acoesDono, TIPOS_EVENTO } from './ui.js';
import { lerArquivo, lerTexto, tipoPorTexto } from './importar.js';
import { cartaoConvite, PERIODOS } from './paginas1.js';

const cab = (t, s) => ctx.cab(t, s);
const porHora = (a, b) => (D(a).inicio || '99').localeCompare(D(b).inicio || '99');

/* =====================================================================
   QUADRO DE HORÁRIOS
   ===================================================================== */
export function pgHorarios(main) {
  cab('Horários de aula', 'o quadro da semana de cada curso');
  const hs = visiveis('horario');
  const dias = [1, 2, 3, 4, 5, 6, ...(hs.some(h => +D(h).dia === 0) ? [0] : [])];
  const hoje = new Date().getDay();
  main.innerHTML = `<div class="acoes-top"><button class="btn" data-a="novo-horario">${IC.mais}Adicionar aula ao quadro</button></div>
  ${hs.length ? `<div class="semana horarios">${dias.map(d => `<div class="dia-col ${d === hoje ? 'hoje' : ''}"><div class="dia-cab"><b>${DIAS[d]}</b></div>
    ${hs.filter(h => +D(h).dia === d).sort(porHora).map(h => { const m = materiaDe(h), c = cursoDe(h); return `<button class="bloco c-${corDe(c)}" ${meu(h) ? `data-a="editar" data-id="${h.id}"` : ''}>
      <span class="hora">${esc(D(h).inicio || '')}${D(h).fim ? '–' + esc(D(h).fim) : ''}</span><b>${esc(D(m).nome || 'aula')}</b>
      <small>${[D(h).sala || D(m).sala, D(m).professor].filter(Boolean).map(esc).join(' · ')}</small>${D(h).obs ? `<small>${esc(D(h).obs)}</small>` : ''}${tagDono(h)}</button>`; }).join('') || '<p class="nota livre">livre</p>'}
  </div>`).join('')}</div>` : vazio('nenhuma aula no quadro ainda.')}`;
}
ACOES['novo-horario'] = () => FORMS.horario(null);
FORMS.horario = (id, pre = {}) => {
  const it = pega(id), d = it ? D(it) : { dia: 1, ...pre };
  if (!minhasMaterias().length) { toast('cadastre uma matéria primeiro'); return FORMS.materia(null); }
  modal(`<h3>${it ? 'Editar aula do quadro' : 'Adicionar aula ao quadro'}</h3>
  <form class="form" id="fh" style="margin-top:16px">
    <label class="f tudo">matéria${selMateria('materia', d.materia)}</label>
    <label class="f">dia da semana<select name="dia">${opts([1, 2, 3, 4, 5, 6, 0].map(i => [i, DIAS[i]]), d.dia)}</select></label>
    <div class="f duas-c"><label class="f">começa<input type="time" name="inicio" value="${esc(d.inicio || '')}" required></label><label class="f">termina<input type="time" name="fim" value="${esc(d.fim || '')}"></label></div>
    <label class="f">sala ou link<input name="sala" value="${esc(d.sala || '')}"></label>
    <label class="f">observação<input name="obs" value="${esc(d.obs || '')}" placeholder="quinzenal, EAD…"></label>
  </form>
  <div class="macts"><button class="btn claro" data-fechar>Cancelar</button><button class="btn" id="sav">Salvar</button></div>`, {
    onOpen: (box, fechar) => {
      box.querySelector('#sav').onclick = e => {
        const f = box.querySelector('#fh'); if (!f.reportValidity()) return;
        tentar(e.currentTarget, async () => {
          const v = valores(f); v.dia = +v.dia;
          it ? await atualizar(it, v) : await criar('horario', v);
          fechar(); toast('salvo'); ctx.render();
        });
      };
    },
  });
};

/* =====================================================================
   CRONOGRAMA DE ESTUDOS (semana na horizontal)
   ===================================================================== */
let semana = inicioSemana(hojeIso());
const TIPOS_EST = ['leitura', 'revisão', 'resumo', 'exercícios', 'videoaula', 'simulado', 'trabalho', 'outro'];

export function pgCronograma(main) {
  const dias = Array.from({ length: 7 }, (_, i) => somaDias(semana, i)), hoje = hojeIso();
  const ests = visiveis('estudo').filter(e => D(e).data >= dias[0] && D(e).data <= dias[6]);
  const hs = visiveis('horario');
  const evs = [...visiveis('evento'), ...visiveis('avaliacao')];
  const feitos = ests.filter(e => D(e).feito).length;
  const ini = deIso(dias[0]), fim = deIso(dias[6]);
  cab('Cronograma de estudos', `${ini.getDate()}${ini.getMonth() !== fim.getMonth() ? ' de ' + MESES[ini.getMonth()] : ''} a ${fim.getDate()} de ${MESES[fim.getMonth()]} · ${feitos} de ${ests.length} feitos`);
  main.innerHTML = `<div class="acoes-top">
    <div class="nav-sem"><button class="ic-btn" data-a="sem" data-v="-7" title="semana anterior">${IC.voltar}</button><button class="btn branco" data-a="sem" data-v="0">esta semana</button><button class="ic-btn" data-a="sem" data-v="7" title="próxima semana">${IC.seta}</button></div>
    <button class="btn" data-a="novo-estudo" data-d="${dias.includes(hoje) ? hoje : dias[0]}">${IC.mais}Novo estudo</button>
    ${ests.length ? `<div class="progresso"><i style="width:${Math.round(feitos / ests.length * 100)}%"></i></div>` : ''}
  </div>
  <div class="semana crono">${dias.map(dt => {
    const dow = deIso(dt).getDay();
    const doDia = ests.filter(e => D(e).data === dt).sort(porHora);
    const aulas = hs.filter(h => +D(h).dia === dow).sort(porHora);
    const marcos = evs.filter(e => D(e).data === dt || (D(e).fim && D(e).data <= dt && D(e).fim >= dt));
    return `<div class="dia-col ${dt === hoje ? 'hoje' : ''}" data-dia="${dt}">
      <div class="dia-cab"><span>${DIAS_C[dow]}</span><b>${deIso(dt).getDate()}</b></div>
      ${marcos.map(e => `<div class="marco ${TIPOS_EVENTO[e.tipo === 'avaliacao' ? 'prova' : D(e).tipo] || ''}">${esc(e.tipo === 'avaliacao' ? (D(e).nome || 'prova') + ' · ' + (D(materiaDe(e)).nome || '') : D(e).titulo)}</div>`).join('')}
      ${aulas.map(h => `<div class="aula-f"><span>${esc(D(h).inicio || '')}</span>${esc(D(materiaDe(h)).nome || 'aula')}</div>`).join('')}
      ${doDia.map(e => { const c = cursoDe(e), m = materiaDe(e), d = D(e); return `<div class="est c-${corDe(c)} ${d.feito ? 'feito' : ''}" data-a="ver-estudo" data-id="${e.id}" role="button" tabindex="0">
        <div class="est-top">${meu(e) ? `<button class="ck ${d.feito ? 'on' : ''}" data-a="feito" data-id="${e.id}" title="${d.feito ? 'desmarcar' : 'marcar como feito'}">${IC.check}</button>` : `<span class="ck ${d.feito ? 'on' : ''}">${IC.check}</span>`}<span class="hora">${esc(d.inicio || '')}${d.fim ? '–' + esc(d.fim) : ''}</span></div>
        <b>${esc(d.titulo)}</b><small>${esc(D(m).nome || D(c).nome || '')}${d.tipo ? ' · ' + esc(d.tipo) : ''}</small>
        <div class="est-pe">${(d.anexos || []).length ? `<span class="clip">${IC.clipe}${d.anexos.length}</span>` : ''}${tagDono(e)}</div></div>`; }).join('')}
      <button class="add-dia" data-a="novo-estudo" data-d="${dt}" title="adicionar">${IC.mais}</button>
    </div>`;
  }).join('')}</div>`;
  // no celular, já abre no dia de hoje
  const h = main.querySelector('.crono .dia-col.hoje'); if (h && h.parentElement.scrollWidth > h.parentElement.clientWidth) h.parentElement.scrollLeft = h.offsetLeft - h.parentElement.offsetLeft - 8;
}
ACOES['sem'] = b => { const v = +b.dataset.v; semana = v ? somaDias(semana, v) : inicioSemana(hojeIso()); ctx.render(); };
ACOES['novo-estudo'] = b => FORMS.estudo(null, { data: b.dataset.d });
ACOES['feito'] = async (b, e) => { e.stopPropagation(); const it = pega(b.dataset.id); await tentar(null, async () => { await atualizar(it, { feito: !D(it).feito }); ctx.render(); }); };
ACOES['ver-estudo'] = b => verEstudo(b.dataset.id);

// o "card" do estudo, com tudo especificado
function verEstudo(id) {
  const it = pega(id); if (!it) return;
  const d = D(it), c = cursoDe(it), m = materiaDe(it);
  const anexos = (d.anexos || []).map(pega).filter(Boolean);
  modal(`<div class="card-est c-${corDe(c)}">
    <div class="ce-top"><div>${tagCurso(c)}${tagDono(it)}<h3>${esc(d.titulo)}</h3></div>${d.feito ? '<span class="pill verde">feito</span>' : '<span class="pill amarelo">a fazer</span>'}</div>
    <dl class="ce-info">
      <div><dt>quando</dt><dd>${diaSemana(d.data)}, ${dataLonga(d.data)}${d.inicio ? ` · ${esc(d.inicio)}${d.fim ? '–' + esc(d.fim) : ''}` : ''}</dd></div>
      ${m ? `<div><dt>matéria</dt><dd><a href="#materia/${m.id}" data-fechar>${esc(D(m).nome)}</a></dd></div>` : ''}
      ${d.tipo ? `<div><dt>tipo</dt><dd>${esc(d.tipo)}</dd></div>` : ''}
    </dl>
    ${!vazioHtml(d.descricao) ? `<div class="rt-ver ce-desc">${limpar(d.descricao)}</div>` : ''}
    <div class="ce-anexos"><h4>${IC.clipe} Materiais ligados</h4>${anexos.length ? anexos.map(cartaoAnexo).join('') : '<p class="nota">nenhum material ligado.</p>'}</div>
  </div>
  <div class="macts">${meu(it) ? `<button class="btn perigo" data-a="apagar" data-id="${it.id}">Apagar</button><span style="flex:1"></span><button class="btn claro" data-a="feito-m" data-id="${it.id}">${d.feito ? 'Desmarcar feito' : 'Marcar como feito'}</button><button class="btn" data-a="editar" data-id="${it.id}" data-fechar>Editar</button>` : '<button class="btn claro" data-fechar>Fechar</button>'}</div>`, { largura: 600 });
}
ACOES['feito-m'] = async b => { const it = pega(b.dataset.id); await tentar(b, async () => { await atualizar(it, { feito: !D(it).feito }); document.querySelector('.mdl')?.remove(); document.body.classList.remove('travado'); ctx.render(); verEstudo(it.id); }); };
const cartaoAnexo = x => {
  const d = D(x), m = materiaDe(x);
  if (x.tipo === 'resumo') return `<div class="anx"><span class="pill verde">resumo</span><div><b>Resumo das aulas · ${esc(D(m).nome || '')}</b><small>${(d.aulas || []).length} aulas</small></div><a class="btn claro peq" href="#materia/${D(x).materia}/resumo" data-fechar>abrir</a></div>`;
  return `<div class="anx"><span class="pill ${x.tipo === 'extra' ? 'roxo' : 'azul'}">${esc(x.tipo === 'extra' ? d.categoria || 'extra' : d.tipo || 'material')}</span><div><b>${esc(d.titulo)}</b><small>${esc(D(m).nome || D(cursoDe(x)).nome || '')}${d.aula ? ' · aula ' + esc(d.aula) : ''}</small>
    ${chipsArquivos(d.arquivos, { cat: false })}${d.link ? `<a class="arq" href="${esc(d.link)}" target="_blank" rel="noopener">${IC.link}<span>abrir link</span></a>` : ''}</div></div>`;
};

FORMS.estudo = (id, pre = {}) => {
  const it = pega(id), d = it ? D(it) : { data: hojeIso(), tipo: 'leitura', ...pre };
  if (!meusCursos().length) { toast('cadastre um curso primeiro'); return FORMS.curso(null); }
  let anexos = [...(d.anexos || [])];
  const alvo = d.materia || (d.curso ? 'c:' + d.curso : '');
  modal(`<h3>${it ? 'Editar estudo' : 'Novo estudo'}</h3>
  <form class="form" id="fe" style="margin-top:16px">
    <label class="f tudo">o que estudar<input name="titulo" value="${esc(d.titulo || '')}" required placeholder="ler capítulo 3 · revisar teoria do crime"></label>
    <label class="f tudo">matéria ou curso${selMateria('alvo', alvo, { soCurso: true, vazio: 'escolha' })}</label>
    <label class="f">data<input type="date" name="data" value="${esc(d.data)}" required></label>
    <label class="f">tipo<select name="tipo">${opts(TIPOS_EST, d.tipo)}</select></label>
    <div class="f duas-c"><label class="f">das<input type="time" name="inicio" value="${esc(d.inicio || '')}"></label><label class="f">até<input type="time" name="fim" value="${esc(d.fim || '')}"></label></div>
    ${it ? '' : `<label class="f">repetir toda semana<select name="repetir">${opts([[0, 'não repetir'], ...[2, 3, 4, 6, 8, 12, 16].map(n => [n - 1, `por ${n} semanas`])], 0)}</select></label>`}
    <div class="f tudo"><span>detalhes</span>${editor('ed-est', d.descricao || '', { ph: 'páginas, capítulos, questões, o que focar…' })}</div>
    <div class="f tudo"><span>materiais ligados</span><div id="anx-lista" class="anx-lista"></div><button type="button" class="btn claro peq" id="anx-add" style="justify-self:start">${IC.clipe}Ligar material da aba Materiais</button></div>
  </form>
  <div class="macts"><button class="btn claro" data-fechar>Cancelar</button><button class="btn" id="sav">Salvar</button></div>`, {
    largura: 640, onOpen: (box, fechar) => {
      const pintar = () => {
        box.querySelector('#anx-lista').innerHTML = anexos.map(pega).filter(Boolean).map(x => `<span class="chip-anx">${esc(x.tipo === 'resumo' ? 'Resumo · ' + (D(materiaDe(x)).nome || '') : D(x).titulo)}<button type="button" data-tira="${x.id}" aria-label="tirar">×</button></span>`).join('') || '<span class="nota">nenhum</span>';
      };
      pintar();
      box.querySelector('#anx-lista').onclick = e => { const t = e.target.closest('[data-tira]'); if (t) { anexos = anexos.filter(a => a !== t.dataset.tira); pintar(); } };
      box.querySelector('#anx-add').onclick = () => escolherAnexos(anexos, lerMateriaOuCurso(box.querySelector('[name=alvo]').value), novos => { anexos = novos; pintar(); });
      box.querySelector('#sav').onclick = e => {
        const f = box.querySelector('#fe'); if (!f.reportValidity()) return;
        tentar(e.currentTarget, async () => {
          const v = valores(f), { curso, materia } = lerMateriaOuCurso(v.alvo), rep = +(v.repetir || 0);
          const dados = { titulo: v.titulo, curso, materia, data: v.data, tipo: v.tipo, inicio: v.inicio, fim: v.fim, descricao: valorEditor('ed-est'), anexos, feito: it ? !!D(it).feito : false };
          if (it) await atualizar(it, dados);
          else await criarVarios('estudo', Array.from({ length: rep + 1 }, (_, i) => ({ ...dados, data: somaDias(v.data, i * 7) })));
          fechar(); toast(rep ? `criado em ${rep + 1} semanas` : 'salvo'); ctx.render();
        });
      };
    },
  });
};

// escolher materiais já guardados (materiais, doutrina/leis e resumos)
function escolherAnexos(atuais, { curso, materia }, pronto) {
  const sel = new Set(atuais);
  const base = [...todos('material'), ...todos('extra'), ...todos('resumo').filter(r => (D(r).aulas || []).length)];
  let fMat = materia || '';
  const matsCom = [...new Set(base.map(x => D(x).materia).filter(Boolean))].map(pega).filter(Boolean).sort(porNome);
  modal(`<h3>Ligar materiais</h3><p class="nota" style="margin:4px 0 14px">escolha o que você vai usar nesse estudo — fica tudo a um clique no card</p>
  <div class="acoes-top" style="margin-bottom:10px"><div class="busca"><input id="anx-q" placeholder="buscar…"></div>
  <select class="campo w-auto" id="anx-m"><option value="">todas as matérias</option>${matsCom.map(m => `<option value="${m.id}" ${m.id === fMat ? 'selected' : ''}>${esc(D(m).nome)}${!meu(m) ? ' · ' + esc(primeiroNome(m.dono)) : ''}</option>`).join('')}</select></div>
  <div class="escolher" id="anx-l"></div>
  <div class="macts"><button class="btn claro" data-fechar>Cancelar</button><button class="btn" id="anx-ok">Ligar <span id="anx-n"></span></button></div>`, {
    largura: 640, onOpen: (box, fechar) => {
      const q = box.querySelector('#anx-q'), ms = box.querySelector('#anx-m'), l = box.querySelector('#anx-l');
      const pintar = () => {
        const t = semAcento(q.value), gem = fMat ? new Set(gemeas(pega(fMat)).map(g => g.id)) : null;
        const lista = base.filter(x => (!gem || gem.has(D(x).materia)) && (!t || semAcento([D(x).titulo, D(materiaDe(x)).nome, (D(x).arquivos || []).map(a => a.nome).join(' ')].join(' ')).includes(t)))
          .sort((a, b) => (D(materiaDe(a)).nome || '').localeCompare(D(materiaDe(b)).nome || '') || (num(D(a).aula) ?? 999) - (num(D(b).aula) ?? 999));
        l.innerHTML = lista.length ? lista.map(x => `<label class="esc-item"><input type="checkbox" value="${x.id}" ${sel.has(x.id) ? 'checked' : ''}><div><b>${esc(x.tipo === 'resumo' ? 'Resumo das aulas' : D(x).titulo)}</b><small>${esc(D(materiaDe(x)).nome || D(cursoDe(x)).nome || '')} · ${esc(x.tipo === 'resumo' ? (D(x).aulas || []).length + ' aulas' : x.tipo === 'extra' ? D(x).categoria : D(x).tipo || 'material')}${(D(x).arquivos || []).length ? ' · ' + D(x).arquivos.length + ' arquivo(s)' : ''}${!meu(x) ? ' · da ' + esc(primeiroNome(x.dono)) : ''}</small></div></label>`).join('') : '<p class="nota" style="padding:14px">nada encontrado. adicione materiais na aba Materiais de aula.</p>';
        box.querySelector('#anx-n').textContent = sel.size ? `(${sel.size})` : '';
      };
      q.oninput = pintar; ms.onchange = () => { fMat = ms.value; pintar(); };
      l.onchange = e => { const c = e.target; if (c.checked) sel.add(c.value); else sel.delete(c.value); box.querySelector('#anx-n').textContent = sel.size ? `(${sel.size})` : ''; };
      box.querySelector('#anx-ok').onclick = () => { pronto([...sel]); fechar(); };
      pintar();
    },
  });
}

/* =====================================================================
   FALTAS E PRESENÇAS
   ===================================================================== */
let diaPres = hojeIso(), fPres = '';
export function pgPresencas(main) {
  cab('Faltas e presenças', 'os dias que vocês foram ou não, e se teve chamada');
  const pres = visiveis('presenca'), mats = visiveis('materia').sort(porNome);
  const dow = deIso(diaPres).getDay();
  const aulasDia = visiveis('horario').filter(h => meu(h) && +D(h).dia === dow).sort(porHora);
  const regDia = todos('presenca').filter(p => meu(p) && D(p).data === diaPres);
  const resumo = mats.map(m => {
    const ps = pres.filter(p => D(p).materia === m.id), t = p => num(D(p).tempos) || 1;
    const faltas = ps.filter(p => D(p).fui === 'não'), max = num(D(m).faltasMax);
    const totF = faltas.reduce((s, p) => s + t(p), 0);
    return { m, aulas: ps.reduce((s, p) => s + t(p), 0), pres: ps.filter(p => D(p).fui === 'sim').reduce((s, p) => s + t(p), 0), faltas: totF, comChamada: faltas.filter(p => D(p).chamada === 'sim').reduce((s, p) => s + t(p), 0), max };
  }).filter(r => r.aulas || r.max != null);
  const hist = pres.filter(p => !fPres || D(p).materia === fPres).sort((a, b) => D(b).data.localeCompare(D(a).data));

  main.innerHTML = `
  <div class="card"><div class="card-top"><div><h2>Registrar o dia</h2><p class="nota">as aulas vêm do quadro de horários. marque se foi e se teve chamada.</p></div>
    <div class="nav-sem"><button class="ic-btn" data-a="dia-pres" data-v="-1">${IC.voltar}</button><input type="date" class="campo w-auto" id="dia-pres" value="${diaPres}"><button class="ic-btn" data-a="dia-pres" data-v="1">${IC.seta}</button></div></div>
    <p class="nota" style="margin:-4px 0 10px">${diaSemana(diaPres)}, ${dataLonga(diaPres)}</p>
    ${aulasDia.length ? `<div class="reg-lista">${aulasDia.map(h => {
      const m = materiaDe(h), r = regDia.find(p => D(p).materia === D(h).materia), d = D(r);
      return `<div class="reg"><div class="reg-txt"><b>${esc(D(m).nome || 'aula')}</b><small>${esc(D(h).inicio || '')}${D(h).fim ? '–' + esc(D(h).fim) : ''} ${tagCurso(cursoDe(h), { curto: true })}</small></div>
        <div class="reg-op"><span class="rot">chamada</span><div class="base peq">${['sim', 'não', 'não sei'].map(o => `<button data-a="reg" data-m="${D(h).materia}" data-k="chamada" data-v="${o}" class="${d.chamada === o ? 'on' : ''}">${o}</button>`).join('')}</div></div>
        <div class="reg-op"><span class="rot">eu fui?</span><div class="base peq">${[['sim', 'fui'], ['não', 'faltei']].map(([o, t]) => `<button data-a="reg" data-m="${D(h).materia}" data-k="fui" data-v="${o}" class="${d.fui === o ? 'on ' + (o === 'sim' ? 'ok' : 'falta') : ''}">${t}</button>`).join('')}</div></div>
        ${r ? `<button class="ib" data-a="editar" data-id="${r.id}" title="detalhes">${IC.editar}</button>` : '<span class="ib-esp"></span>'}</div>`;
    }).join('')}</div>` : `<p class="nota">nenhuma aula sua no quadro de horários nesse dia.</p>`}
    <div style="margin-top:12px"><button class="btn claro peq" data-a="nova-presenca">${IC.mais}Registrar outra aula</button></div>
  </div>
  <div class="card sem-pad"><div class="grupo-top"><h2>Resumo por matéria</h2></div>
    ${resumo.length ? `<div class="tabela"><table><thead><tr><th>matéria</th><th>aulas</th><th>presenças</th><th>faltas</th><th>faltas com chamada</th><th>limite</th></tr></thead><tbody>
    ${resumo.map(r => { const sobra = r.max != null ? r.max - r.faltas : null; return `<tr><td class="forte">${esc(D(r.m).nome)} ${tagDono(r.m)}<span class="sub">${tagCurso(cursoDe(r.m), { curto: true })}</span></td><td class="num">${r.aulas}</td><td class="num">${r.pres}</td><td class="num"><b>${r.faltas}</b></td><td class="num">${r.comChamada}</td>
      <td>${r.max == null ? '<span class="nota">—</span>' : `<span class="pill ${sobra <= 0 ? 'vermelho' : sobra <= 2 ? 'amarelo' : 'verde'}">${sobra <= 0 ? 'estourou' : 'pode faltar ' + sobra}</span><span class="sub">máx. ${r.max}</span>`}</td></tr>`; }).join('')}
    </tbody></table></div>` : vazio('quando registrar as aulas, o resumo aparece aqui.')}
  </div>
  <div class="card sem-pad"><div class="grupo-top"><h2>Histórico</h2><select class="campo w-auto" data-f="pres-materia"><option value="">todas as matérias</option>${mats.map(m => `<option value="${m.id}" ${m.id === fPres ? 'selected' : ''}>${esc(D(m).nome)}</option>`).join('')}</select></div>
    ${hist.length ? `<div class="tabela"><table><thead><tr><th>data</th><th>matéria</th><th>chamada</th><th>presença</th><th>tempos</th><th></th></tr></thead><tbody>
    ${hist.map(p => { const d = D(p); return `<tr><td class="num">${dataBR(d.data)}<span class="sub">${DIAS_C[deIso(d.data).getDay()]}</span></td><td class="forte">${esc(D(materiaDe(p)).nome || '')} ${tagDono(p)}${d.obs ? `<span class="sub">${esc(d.obs)}</span>` : ''}</td>
      <td><span class="pill ${d.chamada === 'sim' ? 'azul' : ''}">${esc(d.chamada || '—')}</span></td><td><span class="pill ${d.fui === 'sim' ? 'verde' : d.fui === 'não' ? 'vermelho' : ''}">${d.fui === 'sim' ? 'fui' : d.fui === 'não' ? 'faltei' : '—'}</span></td><td class="num">${num(d.tempos) || 1}</td><td class="acts">${acoesDono(p)}</td></tr>`; }).join('')}
    </tbody></table></div>` : vazio('nenhum registro ainda.')}
  </div>`;
}
ACOES['dia-pres'] = b => { diaPres = somaDias(diaPres, +b.dataset.v); ctx.render(); };
ACOES['f:dia-pres'] = v => { if (v) { diaPres = v; ctx.render(); } };
ACOES['f:pres-materia'] = v => { fPres = v; ctx.render(); };
ACOES['nova-presenca'] = () => FORMS.presenca(null, { data: diaPres });
ACOES['reg'] = async b => {
  const r = todos('presenca').find(p => meu(p) && D(p).data === diaPres && D(p).materia === b.dataset.m);
  const k = b.dataset.k, v = b.dataset.v;
  await tentar(null, async () => {
    if (r) await atualizar(r, { [k]: D(r)[k] === v ? '' : v });
    else await criar('presenca', { materia: b.dataset.m, data: diaPres, chamada: '', fui: '', tempos: 1, [k]: v });
    ctx.render();
  });
};
FORMS.presenca = (id, pre = {}) => {
  const it = pega(id), d = it ? D(it) : { data: hojeIso(), chamada: 'sim', fui: 'sim', tempos: 1, ...pre };
  if (!minhasMaterias().length) { toast('cadastre uma matéria primeiro'); return FORMS.materia(null); }
  modal(`<h3>${it ? 'Editar registro' : 'Registrar aula'}</h3>
  <form class="form" id="fp" style="margin-top:16px">
    <label class="f tudo">matéria${selMateria('materia', d.materia)}</label>
    <label class="f">data<input type="date" name="data" value="${esc(d.data)}" required></label>
    <label class="f">tempos de aula<input name="tempos" inputmode="numeric" value="${esc(d.tempos ?? 1)}"></label>
    <label class="f">teve chamada?<select name="chamada">${opts([['sim', 'sim'], ['não', 'não'], ['não sei', 'não sei']], d.chamada)}</select></label>
    <label class="f">fui?<select name="fui">${opts([['sim', 'fui'], ['não', 'faltei']], d.fui)}</select></label>
    <label class="f tudo">observação<input name="obs" value="${esc(d.obs || '')}" placeholder="atestado, aula cancelada…"></label>
  </form>
  <div class="macts">${it ? `<button class="btn perigo" data-a="apagar" data-id="${it.id}" style="margin-right:auto">Apagar</button>` : ''}<button class="btn claro" data-fechar>Cancelar</button><button class="btn" id="sav">Salvar</button></div>`, {
    onOpen: (box, fechar) => {
      box.querySelector('#sav').onclick = e => {
        const f = box.querySelector('#fp'); if (!f.reportValidity()) return;
        tentar(e.currentTarget, async () => {
          const v = valores(f); v.tempos = num(v.tempos) || 1;
          it ? await atualizar(it, v) : await criar('presenca', v);
          fechar(); toast('salvo'); ctx.render();
        });
      };
    },
  });
};

/* =====================================================================
   CALENDÁRIO MENSAL
   ===================================================================== */
let mes = hojeIso().slice(0, 7);
const TIPOS_EV = Object.keys(TIPOS_EVENTO).filter(t => t !== 'estudo');
function itensDoDia(dt, evs, avs) {
  return [
    ...evs.filter(e => D(e).data === dt || (D(e).fim && D(e).data <= dt && D(e).fim >= dt)).map(e => ({ id: e.id, titulo: D(e).titulo, tipo: D(e).tipo || 'evento', it: e, hora: D(e).hora })),
    ...avs.filter(a => D(a).data === dt).map(a => ({ id: a.id, titulo: `${D(a).nome || 'avaliação'} · ${D(materiaDe(a)).nome || ''}`, tipo: 'prova', it: a, av: true })),
  ].sort((a, b) => (a.hora || '').localeCompare(b.hora || ''));
}
export function pgCalendario(main) {
  const [y, m] = mes.split('-').map(Number);
  cab('Calendário', `${MESES[m - 1]} de ${y}`);
  const evs = visiveis('evento'), avs = visiveis('avaliacao');
  const prim = new Date(y, m - 1, 1), ini = somaDias(iso(prim), -prim.getDay());
  const dias = Array.from({ length: 42 }, (_, i) => somaDias(ini, i));
  const semanas = dias[35].slice(0, 7) === mes ? 6 : 5;
  const hoje = hojeIso();
  const doMes = [...evs.filter(e => D(e).data.slice(0, 7) === mes || (D(e).fim && D(e).data.slice(0, 7) <= mes && D(e).fim.slice(0, 7) >= mes)), ...avs.filter(a => (D(a).data || '').slice(0, 7) === mes)]
    .sort((a, b) => (D(a).data || '').localeCompare(D(b).data || ''));
  const lotes = [...new Set(todos('evento').filter(e => meu(e) && D(e).lote).map(e => D(e).lote))];
  main.innerHTML = `<div class="acoes-top">
    <div class="nav-sem"><button class="ic-btn" data-a="mes" data-v="-1">${IC.voltar}</button><button class="btn branco" data-a="mes" data-v="0">hoje</button><button class="ic-btn" data-a="mes" data-v="1">${IC.seta}</button></div>
    <button class="btn" data-a="novo-evento" data-d="">${IC.mais}Novo evento</button>
    <button class="btn claro" data-a="importar">${IC.importar}Importar calendário da faculdade</button>
    ${lotes.length ? `<button class="btn claro" data-a="desfazer-imp">Desfazer importação</button>` : ''}
    <div class="legenda">${TIPOS_EV.map(t => `<span><i class="lg ${TIPOS_EVENTO[t]}"></i>${t}</span>`).join('')}</div>
  </div>
  <div class="mes"><div class="mes-cab">${DIAS_C.map(d => `<span>${d}</span>`).join('')}</div>
  <div class="mes-grade">${dias.slice(0, semanas * 7).map(dt => { const its = itensDoDia(dt, evs, avs); return `<div class="cel ${dt.slice(0, 7) !== mes ? 'fora' : ''} ${dt === hoje ? 'hoje' : ''}" data-a="dia-cal" data-d="${dt}">
    <span class="n">${+dt.slice(8)}</span>${its.slice(0, 3).map(x => `<button class="ev ${TIPOS_EVENTO[x.tipo] || ''}" data-a="${x.av ? 'editar' : 'ver-evento'}" data-id="${x.id}" title="${esc(x.titulo)}">${esc(x.titulo)}</button>`).join('')}${its.length > 3 ? `<span class="mais">+${its.length - 3}</span>` : ''}</div>`; }).join('')}</div></div>
  <div class="card sem-pad" style="margin-top:14px"><div class="grupo-top"><h2>Tudo de ${MESES[m - 1]}</h2></div>
    ${doMes.length ? `<div class="linhas">${doMes.map(x => { const d = D(x), av = x.tipo === 'avaliacao', tp = av ? 'prova' : d.tipo || 'evento'; return `<div class="linha-item clicavel" data-a="${av ? 'editar' : 'ver-evento'}" data-id="${x.id}">
      <span class="dia"><b>${+d.data.slice(8)}</b>${DIAS_C[deIso(d.data).getDay()]}</span>
      <div class="li-txt"><b>${esc(av ? `${d.nome || 'avaliação'} · ${D(materiaDe(x)).nome || ''}` : d.titulo)}</b><small>${d.fim ? 'até ' + dataBR(d.fim) + ' · ' : ''}${d.hora ? esc(d.hora) + ' · ' : ''}${av ? 'da aba de notas' : esc(d.obs || '')} ${tagCurso(cursoDe(x), { curto: true })}${tagDono(x)}</small></div>
      <span class="pill ${TIPOS_EVENTO[tp] || ''}">${esc(tp)}</span></div>`; }).join('')}</div>` : vazio('nada nesse mês.')}
  </div>`;
}
ACOES['mes'] = b => { const v = +b.dataset.v; if (!v) mes = hojeIso().slice(0, 7); else { const [y, m] = mes.split('-').map(Number); const d = new Date(y, m - 1 + v, 1); mes = iso(d).slice(0, 7); } ctx.render(); };
ACOES['dia-cal'] = (b, e) => { if (e.target.closest('.ev')) return; FORMS.evento(null, { data: b.dataset.d }); };
ACOES['novo-evento'] = () => FORMS.evento(null, { data: mes === hojeIso().slice(0, 7) ? hojeIso() : mes + '-01' });
ACOES['ver-evento'] = (b, e) => { e.stopPropagation(); const it = pega(b.dataset.id); if (meu(it)) return FORMS.evento(it.id); verEvento(it); };
function verEvento(it) {
  const d = D(it);
  modal(`<h3>${esc(d.titulo)}</h3><p class="nota" style="margin:4px 0 14px">${dataLonga(d.data)}${d.fim ? ' a ' + dataLonga(d.fim) : ''}${d.hora ? ' · ' + esc(d.hora) : ''} · da ${esc(primeiroNome(it.dono))}</p>
  <p><span class="pill ${TIPOS_EVENTO[d.tipo] || ''}">${esc(d.tipo || 'evento')}</span> ${tagCurso(cursoDe(it))}</p>${d.obs ? `<p style="margin-top:12px">${esc(d.obs)}</p>` : ''}
  <div class="macts"><button class="btn claro" data-fechar>Fechar</button></div>`);
}
FORMS.evento = (id, pre = {}) => {
  const it = pega(id), d = it ? D(it) : { tipo: 'evento', ...pre };
  const alvo = d.materia || (d.curso ? 'c:' + d.curso : '');
  modal(`<h3>${it ? 'Editar evento' : 'Novo evento'}</h3>
  <form class="form" id="fev" style="margin-top:16px">
    <label class="f tudo">título<input name="titulo" value="${esc(d.titulo || '')}" required placeholder="AV1 de Penal · feriado · entrega do trabalho"></label>
    <label class="f">tipo<select name="tipo">${opts(TIPOS_EV, d.tipo)}</select></label>
    <label class="f">horário<input type="time" name="hora" value="${esc(d.hora || '')}"></label>
    <label class="f">data<input type="date" name="data" value="${esc(d.data || '')}" required></label>
    <label class="f">até (se durar vários dias)<input type="date" name="fim" value="${esc(d.fim || '')}"></label>
    <label class="f tudo">curso ou matéria${selMateria('alvo', alvo, { soCurso: true, req: false, vazio: 'nenhum (geral)' })}</label>
    <label class="f tudo">observação<input name="obs" value="${esc(d.obs || '')}"></label>
  </form>
  <div class="macts">${it ? `<button class="btn perigo" data-a="apagar" data-id="${it.id}" style="margin-right:auto">Apagar</button>` : ''}<button class="btn claro" data-fechar>Cancelar</button><button class="btn" id="sav">Salvar</button></div>`, {
    onOpen: (box, fechar) => {
      box.querySelector('#sav').onclick = e => {
        const f = box.querySelector('#fev'); if (!f.reportValidity()) return;
        tentar(e.currentTarget, async () => {
          const v = valores(f), { curso, materia } = lerMateriaOuCurso(v.alvo); delete v.alvo;
          if (v.fim && v.fim <= v.data) v.fim = '';
          const dados = { ...v, curso, materia };
          it ? await atualizar(it, dados) : await criar('evento', dados);
          fechar(); toast('salvo'); ctx.render();
        });
      };
    },
  });
};

// importar o calendário da faculdade
ACOES['importar'] = () => {
  const agora = new Date(), anoP = agora.getMonth() >= 10 ? agora.getFullYear() + 1 : agora.getFullYear();
  modal(`<h3>Importar calendário da faculdade</h3><p class="nota" style="margin:4px 0 16px">mande o PDF do calendário acadêmico (ou um arquivo .ics do Google Agenda, ou cole o texto). antes de importar, você confere tudo.</p>
  <div id="imp-passo">
  <form class="form" id="fi">
    <label class="f">curso${selCurso('curso', '', { req: false, vazio: 'nenhum (geral)' })}</label>
    <label class="f">ano (quando o calendário não diz)<input name="ano" inputmode="numeric" value="${anoP}"></label>
    <div class="f tudo"><span>arquivo</span><label class="soltar"><input type="file" name="arq" accept=".pdf,.ics,.csv,.txt,application/pdf,text/calendar,text/plain,text/csv" hidden>${IC.importar}<span id="arq-nome"><b>escolher arquivo</b> · PDF, .ics, .csv ou .txt</span></label></div>
    <label class="f tudo">ou cole o texto do calendário<textarea name="texto" rows="5" placeholder="15/02 – Início das aulas&#10;03/03 a 05/03 – Carnaval (sem aula)&#10;20/04 a 30/04 – AV1"></textarea></label>
  </form>
  <div class="macts"><button class="btn claro" data-fechar>Cancelar</button><button class="btn" id="ler">Ler calendário</button></div></div>`, {
    largura: 720, onOpen: (box, fechar) => {
      const f = box.querySelector('#fi'), inp = f.arq;
      inp.onchange = () => { box.querySelector('#arq-nome').innerHTML = inp.files[0] ? `<b>${esc(inp.files[0].name)}</b>` : '<b>escolher arquivo</b>'; };
      const zona = f.querySelector('.soltar');
      zona.ondragover = e => { e.preventDefault(); zona.classList.add('on'); };
      zona.ondragleave = () => zona.classList.remove('on');
      zona.ondrop = e => { e.preventDefault(); zona.classList.remove('on'); if (e.dataTransfer.files[0]) { inp.files = e.dataTransfer.files; inp.onchange(); } };
      box.querySelector('#ler').onclick = e => tentar(e.currentTarget, async aviso => {
        const ano = +f.ano.value || anoP, arq = inp.files[0], txt = f.texto.value.trim();
        if (!arq && !txt) return toast('escolha o arquivo ou cole o texto');
        aviso('lendo…');
        const lista = arq ? await lerArquivo(arq, ano) : lerTexto(txt, ano);
        if (!lista.length) return toast('não achei datas nesse arquivo. tente colar o texto.');
        conferir(box, fechar, lista, f.curso.value, arq ? arq.name : 'texto colado');
      });
    },
  });
};
function conferir(box, fechar, lista, curso, origem) {
  const passo = box.querySelector('#imp-passo');
  passo.innerHTML = `<p class="nota" style="margin-bottom:10px">achei <b>${lista.length}</b> datas em <b>${esc(origem)}</b>. desmarque o que não quiser e ajuste o que precisar.</p>
  <div class="tabela conf"><table><thead><tr><th><input type="checkbox" id="todos" checked></th><th>data</th><th>até</th><th>evento</th><th>tipo</th></tr></thead><tbody>
  ${lista.map((e, i) => `<tr data-i="${i}"><td><input type="checkbox" class="ok" checked></td><td><input type="date" class="ci" data-k="data" value="${e.data}"></td><td><input type="date" class="ci" data-k="fim" value="${e.fim || ''}"></td>
   <td><input class="ci largo" data-k="titulo" value="${esc(e.titulo)}"></td><td><select class="ci" data-k="tipo">${opts(TIPOS_EV, e.tipo)}</select></td></tr>`).join('')}
  </tbody></table></div>
  <div class="macts"><button class="btn claro" data-fechar>Cancelar</button><button class="btn" id="imp-ok">Importar ${lista.length} eventos</button></div>`;
  const conta = () => { const n = passo.querySelectorAll('.ok:checked').length; passo.querySelector('#imp-ok').textContent = `Importar ${n} evento${n === 1 ? '' : 's'}`; };
  passo.querySelector('#todos').onchange = e => { passo.querySelectorAll('.ok').forEach(c => c.checked = e.target.checked); conta(); };
  passo.querySelector('tbody').onchange = conta;
  passo.querySelector('#imp-ok').onclick = e => tentar(e.currentTarget, async () => {
    const lote = 'imp-' + Date.now().toString(36), quandoImp = new Date().toISOString().slice(0, 10);
    const dados = [...passo.querySelectorAll('tbody tr')].filter(tr => tr.querySelector('.ok').checked).map(tr => {
      const g = k => tr.querySelector(`[data-k="${k}"]`).value.trim();
      const o = { titulo: g('titulo') || 'evento', data: g('data'), fim: g('fim'), tipo: g('tipo'), curso, materia: '', obs: '', lote, loteNome: `${origem} · ${dataBR(quandoImp)}` };
      if (o.fim && o.fim <= o.data) o.fim = '';
      return o;
    }).filter(o => o.data);
    if (!dados.length) return toast('nada marcado');
    await criarVarios('evento', dados);
    fechar(); toast(`${dados.length} eventos no calendário`);
    mes = dados.map(d => d.data).sort()[0].slice(0, 7); ctx.render();
  });
}
ACOES['desfazer-imp'] = () => {
  const meus = todos('evento').filter(e => meu(e) && D(e).lote);
  const lotes = [...new Set(meus.map(e => D(e).lote))].map(l => ({ l, nome: D(meus.find(e => D(e).lote === l)).loteNome || l, n: meus.filter(e => D(e).lote === l).length }));
  modal(`<h3>Desfazer importação</h3><p class="nota" style="margin:4px 0 14px">apaga todos os eventos que vieram de uma importação (os que você criou na mão ficam)</p>
  <div class="linhas">${lotes.map(x => `<div class="linha-item"><div class="li-txt"><b>${esc(x.nome)}</b><small>${x.n} eventos</small></div><button class="btn perigo peq" data-a="apagar-lote" data-l="${x.l}">Apagar</button></div>`).join('')}</div>
  <div class="macts"><button class="btn claro" data-fechar>Fechar</button></div>`);
};
ACOES['apagar-lote'] = async b => {
  if (!conf2(b, 'apagar mesmo?')) return;
  const lista = todos('evento').filter(e => meu(e) && D(e).lote === b.dataset.l);
  await tentar(b, async () => { await apagarVarios(lista); document.querySelectorAll('.mdl').forEach(m => m.remove()); document.body.classList.remove('travado'); toast(`${lista.length} eventos apagados`); ctx.render(); });
};

/* =====================================================================
   MURAL / AVISOS
   ===================================================================== */
export function pgMural(main) {
  cab('Mural', 'recados, avisos e combinados entre vocês');
  try { localStorage.setItem('fac-lido-' + ST.eu, new Date().toISOString()); } catch (e) {}
  main.innerHTML = `<div class="mural">
    <div class="avisos" id="avisos"></div>
    <div class="chat card sem-pad"><div class="msgs" id="msgs"></div>
    <div class="compor">${editor('ed-msg', '', { ph: 'escreva um recado… (Enter envia · Shift+Enter pula linha)' })}
      <div class="compor-pe"><label class="ck-l"><input type="checkbox" id="fixar"> fixar como aviso</label><button class="btn" data-a="enviar-msg">${IC.enviar}Enviar</button></div></div></div>
  </div>`;
  pintarMural(true);
  document.getElementById('ed-msg').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ACOES['enviar-msg'](document.querySelector('[data-a="enviar-msg"]')); } });
}
export function pintarMural(descer) {
  const box = document.getElementById('msgs'); if (!box) return;
  const msgs = todos('mensagem').sort((a, b) => a.criado_em.localeCompare(b.criado_em));
  const perto = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
  const av = msgs.filter(m => D(m).aviso).reverse();
  document.getElementById('avisos').innerHTML = av.length ? `<h4>${IC.pino} Avisos fixados</h4>${av.map(m => `<div class="aviso-f"><div class="rt-ver">${limpar(D(m).html)}</div><small>${esc(primeiroNome(m.dono))} · ${quando(m.criado_em)}${meu(m) ? ` · <button data-a="fixar" data-id="${m.id}">desafixar</button>` : ''}</small></div>`).join('')}` : '';
  let ultimoDia = '';
  box.innerHTML = msgs.length ? msgs.map(m => {
    const dia = m.criado_em.slice(0, 10), sep = dia !== ultimoDia ? `<div class="sep-dia"><span>${dataLonga(iso(new Date(m.criado_em)))}</span></div>` : ''; ultimoDia = dia;
    return `${sep}<div class="msg-b ${meu(m) ? 'eu' : ''}" id="m-${m.id}"><div class="bolha">${!meu(m) ? `<b class="autor">${esc(primeiroNome(m.dono))}</b>` : ''}${D(m).aviso ? '<span class="pill amarelo">aviso</span>' : ''}<div class="rt-ver">${limpar(D(m).html)}</div>
      <small>${new Date(m.criado_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}${D(m).editado ? ' · editado' : ''}</small></div>
      ${meu(m) ? `<div class="msg-acts"><button class="ib" data-a="fixar" data-id="${m.id}" title="${D(m).aviso ? 'desafixar' : 'fixar como aviso'}">${IC.pino}</button><button class="ib" data-a="editar" data-id="${m.id}" title="editar">${IC.editar}</button><button class="ib perigo" data-a="apagar" data-id="${m.id}" title="apagar">${IC.lixo}</button></div>` : ''}</div>`;
  }).join('') : '<p class="nota" style="text-align:center;padding:40px 10px">nenhuma mensagem ainda. manda a primeira!</p>';
  if (descer || perto) box.scrollTop = box.scrollHeight;
}
ACOES['enviar-msg'] = async b => {
  const html = valorEditor('ed-msg'); if (vazioHtml(html)) return;
  await tentar(b, async () => {
    await criar('mensagem', { html, aviso: document.getElementById('fixar').checked });
    document.getElementById('ed-msg').innerHTML = ''; document.getElementById('fixar').checked = false;
    pintarMural(true); document.getElementById('ed-msg').focus();
  });
};
ACOES['fixar'] = async b => { const it = pega(b.dataset.id); await tentar(null, async () => { await atualizar(it, { aviso: !D(it).aviso }); pintarMural(); toast(D(pega(it.id)).aviso ? 'fixado nos avisos' : 'desafixado'); }); };
FORMS.mensagem = id => {
  const it = pega(id);
  modal(`<h3>Editar mensagem</h3><div style="margin-top:14px">${editor('ed-msg2', D(it).html)}</div>
  <div class="macts"><button class="btn claro" data-fechar>Cancelar</button><button class="btn" id="sav">Salvar</button></div>`, {
    largura: 600, onOpen: (box, fechar) => {
      box.querySelector('#sav').onclick = e => { const html = valorEditor('ed-msg2'); if (vazioHtml(html)) return; tentar(e.currentTarget, async () => { await atualizar(it, { html, editado: true }); fechar(); pintarMural(); }); };
    },
  });
};

/* =====================================================================
   CURSOS (e ajustes)
   ===================================================================== */
const TIPOS_CURSO = ['graduação', 'pós-graduação', 'tecnólogo', 'concurso', 'curso livre', 'outro'];
export function pgCursos(main) {
  cab('Cursos e ajustes', 'seus cursos, matérias e o espaço compartilhado');
  const eu = ST.membros.find(m => m.usuario === ST.eu) || {};
  const cs = meusCursos();
  main.innerHTML = `
  <div class="card sem-pad"><div class="grupo-top"><div><h2>Meus cursos</h2><p class="nota">cada curso separa matérias, notas, materiais, horários e faltas</p></div><button class="btn peq" data-a="novo-curso">${IC.mais}Novo curso</button></div>
    ${cs.length ? `<div class="linhas">${cs.map(c => { const ms = minhasMaterias(c.id); return `<div class="linha-item curso-l">
      <span class="bola c-${corDe(c)}"></span><div class="li-txt"><b>${esc(D(c).nome)}</b><small>${[D(c).tipo, D(c).instituicao, D(c).modalidade, D(c).periodo].filter(Boolean).map(esc).join(' · ')}</small>
      <div class="mats-l">${ms.map(m => `<a class="chip-m" href="#materia/${m.id}">${esc(D(m).nome)}${D(m).periodo ? `<small>${esc(D(m).periodo)}</small>` : ''}</a>`).join('')}<button class="chip-m add" data-a="nova-materia-c" data-c="${c.id}">${IC.mais}matéria</button></div></div>
      ${acoesDono(c)}</div>`; }).join('')}</div>` : vazio('nenhum curso ainda.', `<button class="btn" data-a="novo-curso">${IC.mais}Novo curso</button>`)}
  </div>
  <div class="duas">
    <div class="card"><h2>Seu nome</h2><p class="desc">é como a outra vê você no mural e nas anotações</p>
      <form id="fnome" class="linha-form"><input class="campo" name="nome" value="${esc(eu.nome || '')}" required><button class="btn">Salvar</button></form></div>
    <div class="card"><h2>Espaço compartilhado</h2><p class="desc">${esc(ST.espaco.nome)} · ${ST.membros.map(m => esc(m.nome || 'sem nome')).join(' e ')}</p>
      <div class="convite-l"><span class="nota">código pra entrar:</span><button class="codigo" data-a="copiar-codigo" title="copiar">${esc(ST.espaco.codigo)}${IC.copiar}</button></div></div>
  </div>
  <div class="duas">
    <div class="card"><h2>Cópia de segurança</h2><p class="desc">baixa tudo o que está cadastrado (os textos; os arquivos continuam guardados no sistema)</p>
      <button class="btn claro" data-a="backup">${IC.baixar}Baixar cópia</button></div>
    <div class="card"><h2>Resumos com o Claude</h2><p class="desc">cada matéria tem um resumo só, que cresce aula por aula. na aba <b>Resumo das aulas</b>, o botão <b>Pedir próxima aula ao Claude</b> copia o resumo atual + o pedido certinho, pra ele só complementar.</p></div>
  </div>`;
  main.querySelector('#fnome').onsubmit = e => { e.preventDefault(); tentar(e.submitter, async () => { await mudarMeuNome(e.target.nome.value.trim()); toast('nome salvo'); ctx.moldura(); ctx.render(); }); };
}
ACOES['novo-curso'] = () => FORMS.curso(null);
ACOES['nova-materia-c'] = b => FORMS.materia(null, { curso: b.dataset.c });
ACOES['curso-rapido'] = b => FORMS.curso(null, { nome: b.dataset.nome === 'Outro curso' ? '' : b.dataset.nome, tipo: b.dataset.tipo });
ACOES['copiar-codigo'] = async () => { await copiar(ST.espaco.codigo); toast('código copiado: ' + ST.espaco.codigo); };
ACOES['backup'] = () => {
  const dados = { espaco: ST.espaco.nome, membros: ST.membros.map(m => ({ id: m.usuario, nome: m.nome })), exportado_em: new Date().toISOString(), itens: [...ST.itens.values()] };
  baixar(`estudos-copia-${hojeIso()}.json`, JSON.stringify(dados, null, 1), 'application/json'); toast('cópia baixada');
};
FORMS.curso = (id, pre = {}) => {
  const it = pega(id), d = it ? D(it) : { tipo: 'graduação', cor: CORES[meusCursos().length % CORES.length], ...pre };
  modal(`<h3>${it ? 'Editar curso' : 'Novo curso'}</h3>
  <form class="form" id="fc" style="margin-top:16px">
    <label class="f tudo">nome<input name="nome" value="${esc(d.nome || '')}" required placeholder="Direito · Pós em Direito Digital · Concurso PRF"></label>
    <label class="f">nome curto (pros filtros)<input name="sigla" value="${esc(d.sigla || '')}" placeholder="Direito · Pós · PRF" maxlength="18"></label>
    <label class="f">tipo<select name="tipo">${opts(TIPOS_CURSO, d.tipo)}</select></label>
    <label class="f">instituição<input name="instituicao" value="${esc(d.instituicao || '')}"></label>
    <label class="f">modalidade<select name="modalidade">${opts(['', 'presencial', 'EAD', 'híbrido'], d.modalidade || '')}</select></label>
    <label class="f">período atual<input name="periodo" list="lper2" value="${esc(d.periodo || '')}" placeholder="6º período"><datalist id="lper2">${PERIODOS.map(p => `<option value="${p}">`).join('')}</datalist></label>
    <label class="f">nota final<select name="calculo">${opts([['soma', 'soma dos pontos'], ['media', 'média das notas']], d.calculo || 'soma')}</select></label>
    <label class="f">pra passar (opcional)<input name="aprovacao" inputmode="decimal" value="${esc(d.aprovacao ?? '')}" placeholder="ex.: 6"></label>
    <div class="f"><span>cor</span><div class="cores">${CORES.map(c => `<label class="cor c-${c}"><input type="radio" name="cor" value="${c}" ${c === d.cor ? 'checked' : ''}><i></i></label>`).join('')}</div></div>
  </form>
  <div class="macts"><button class="btn claro" data-fechar>Cancelar</button><button class="btn" id="sav">Salvar</button></div>`, {
    onOpen: (box, fechar) => {
      box.querySelector('#sav').onclick = e => {
        const f = box.querySelector('#fc'); if (!f.reportValidity()) return;
        tentar(e.currentTarget, async () => {
          const v = valores(f);
          it ? await atualizar(it, v) : await criar('curso', v);
          fechar(); toast('salvo'); ctx.render();
        });
      };
    },
  });
};
