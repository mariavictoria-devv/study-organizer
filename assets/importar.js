// Lê o calendário acadêmico (PDF, .ics do Google/Outlook, planilha .csv ou texto colado)
// e devolve uma lista de eventos { data, fim, titulo, tipo } pra conferir antes de importar.
import { MESES, semAcento } from './comum.js';

const MES_RX = '(janeiro|fevereiro|marco|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)';
const mesNum = t => { const s = semAcento(t).slice(0, 3); return ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'].indexOf(s) + 1; };
const p2 = n => String(n).padStart(2, '0');
const ano4 = (y, padrao) => { if (!y) return padrao; y = +y; return y < 100 ? 2000 + y : y; };
const valida = (y, m, d) => { const dt = new Date(y, m - 1, d); return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d; };
const mk = (y, m, d) => valida(y, m, d) ? `${y}-${p2(m)}-${p2(d)}` : null;

export function tipoPorTexto(t) {
  const s = semAcento(t);
  if (/\b(prova|provas|avaliac|av ?\d|ap ?\d|a\d\b|exame|segunda chamada|2a chamada|simulado|p1\b|p2\b|n1\b|n2\b)/.test(s)) return 'prova';
  if (/(feriado|recesso|ponto facultativo|carnaval|natal|pascoa|paixao|corpus|tiradentes|independencia|finados|proclamacao|consciencia negra|confraterniza|dia do trabalho|aparecida|sao jorge|sao sebastiao)/.test(s)) return 'feriado';
  if (/(entrega|prazo|postagem|tcc|trabalho|atividade|portfolio|envio)/.test(s)) return 'entrega';
  if (/(inicio|termino|fim |encerramento|matricula|rematricula|semestre|periodo letivo|aula inaugural|colacao|trancamento|ajuste|lancamento de notas|resultado)/.test(s)) return 'acadêmico';
  return 'evento';
}

const SEMANA = /\b(segunda|terça|terca|quarta|quinta|sexta)(-feira)?\b|\b(sábado|sabado|domingo)\b|\b(seg|ter|qua|qui|sex|sáb|sab|dom)\b\.?/gi;
function limparTitulo(t) {
  return t.replace(SEMANA, ' ')
    .replace(/\(\s*\)/g, ' ')
    .replace(/^[\s\-–—:|;,.•*]+|[\s\-–—:|;,.•*]+$/g, '')
    .replace(/\s*[|;]\s*/g, ' · ')
    .replace(/\s{2,}/g, ' ').trim();
}

// encontra as datas de uma linha de texto
function datasDaLinha(linha, anoPadrao, mesAtual) {
  const achados = [];
  let resto = linha;
  const tira = m => { resto = resto.replace(m, ' '); };
  const R = [
    // 15/02/2027 a 20/02/2027  ·  15/02 a 20/02
    [new RegExp(String.raw`\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\s*(?:a|à|até|ate|-|–|—)\s*(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b`, 'gi'),
      m => { const y2 = ano4(m[6], ano4(m[3], anoPadrao)), y1 = ano4(m[3], y2); return [mk(y1, +m[2], +m[1]), mk(y2, +m[5], +m[4])]; }],
    // 15 a 20/02/2027  ·  15 e 16/02
    [new RegExp(String.raw`\b(\d{1,2})\s*(?:a|à|até|ate|e|-|–|—)\s*(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b`, 'gi'),
      m => { const y = ano4(m[4], anoPadrao); return [mk(y, +m[3], +m[1]), mk(y, +m[3], +m[2])]; }],
    // 15 a 20 de fevereiro (de 2027)
    [new RegExp(String.raw`\b(\d{1,2})º?\s*(?:a|à|até|ate|e|-|–)\s*(\d{1,2})º?\s+(?:de\s+)?${MES_RX}\.?(?:\s+(?:de\s+)?(\d{4}))?`, 'gi'),
      m => { const y = ano4(m[4], anoPadrao), mm = mesNum(m[3]); return [mk(y, mm, +m[1]), mk(y, mm, +m[2])]; }],
    // 15/02/2027  ·  15/02
    [new RegExp(String.raw`\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b`, 'gi'),
      m => { const y = ano4(m[3], anoPadrao); return [mk(y, +m[2], +m[1]), null]; }],
    // 2027-02-15
    [/\b(\d{4})-(\d{2})-(\d{2})\b/g, m => [mk(+m[1], +m[2], +m[3]), null]],
    // 15 de fevereiro (de 2027)  ·  1º de março
    [new RegExp(String.raw`\b(\d{1,2})º?\s+(?:de\s+)?${MES_RX}\.?(?:\s+(?:de\s+)?(\d{4}))?\b`, 'gi'),
      m => { const y = ano4(m[3], anoPadrao); return [mk(y, mesNum(m[2]), +m[1]), null]; }],
  ];
  for (const [rx, f] of R) {
    for (const m of [...resto.matchAll(rx)]) {
      const [a, b] = f(m);
      if (a) { achados.push({ data: a, fim: b && b > a ? b : '' }); tira(m[0]); }
    }
  }
  // tabela por mês: "15 - Início das aulas" (o mês veio num título antes)
  if (!achados.length && mesAtual) {
    const m = resto.match(/^\s*(\d{1,2})º?(?:\s*(?:a|à|e|-|–)\s*(\d{1,2}))?\s*(?:[-–—:.|)]|\s{2,}|\t)\s*(.+)$/);
    if (m) {
      const a = mk(mesAtual.ano, mesAtual.mes, +m[1]), b = m[2] ? mk(mesAtual.ano, mesAtual.mes, +m[2]) : null;
      if (a) { achados.push({ data: a, fim: b && b > a ? b : '' }); resto = m[3]; }
    }
  }
  return { achados, resto };
}

export function lerTexto(texto, anoPadrao) {
  const linhas = String(texto).replace(/\r/g, '').split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const eventos = []; let mesAtual = null, anterior = '';
  for (let i = 0; i < linhas.length; i++) {
    const l = linhas[i];
    // linha que é só o nome do mês (ex.: "FEVEREIRO 2027" ou "Março/2027")
    const cab = semAcento(l).match(new RegExp(`^${MES_RX}\\s*(?:de\\s*|\\/\\s*|-\\s*)?(\\d{4})?$`));
    if (cab) { mesAtual = { mes: mesNum(cab[1]), ano: cab[2] ? +cab[2] : (mesAtual && mesNum(cab[1]) < mesAtual.mes ? (mesAtual.ano + 1) : (mesAtual ? mesAtual.ano : anoPadrao)) }; continue; }
    const anoMes = mesAtual ? mesAtual.ano : anoPadrao;
    const { achados, resto } = datasDaLinha(l, anoMes, mesAtual);
    if (!achados.length) { anterior = l; continue; }
    let titulo = limparTitulo(resto);
    // data sozinha na linha: o texto costuma estar na linha seguinte (ou na anterior)
    if (!titulo || titulo.length < 3) {
      const prox = linhas[i + 1];
      if (prox && !datasDaLinha(prox, anoMes, null).achados.length) { titulo = limparTitulo(prox); i++; }
      else titulo = limparTitulo(anterior) || 'evento';
    }
    for (const a of achados) eventos.push({ ...a, titulo: titulo.slice(0, 140), tipo: tipoPorTexto(titulo) });
    anterior = '';
  }
  return unicos(eventos);
}

export function lerIcs(texto) {
  const desdobrado = String(texto).replace(/\r/g, '').replace(/\n[ \t]/g, '');
  const eventos = [];
  for (const bloco of desdobrado.split('BEGIN:VEVENT').slice(1)) {
    const campo = k => { const m = bloco.match(new RegExp(`^${k}(?:;[^:\\n]*)?:(.*)$`, 'm')); return m ? m[1].trim() : ''; };
    const dt = s => { const m = s.match(/^(\d{4})(\d{2})(\d{2})/); return m ? `${m[1]}-${m[2]}-${m[3]}` : null; };
    const ini = dt(campo('DTSTART')); if (!ini) continue;
    let fim = dt(campo('DTEND'));
    const diaInteiro = /^\d{8}$/.test(campo('DTSTART'));
    if (fim && diaInteiro) { const d = new Date(+fim.slice(0, 4), +fim.slice(5, 7) - 1, +fim.slice(8, 10) - 1); fim = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; }
    const tit = campo('SUMMARY').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\n/gi, ' ') || 'evento';
    const hora = !diaInteiro ? (campo('DTSTART').match(/T(\d{2})(\d{2})/) || []).slice(1).join(':') : '';
    eventos.push({ data: ini, fim: fim && fim > ini ? fim : '', titulo: tit, tipo: tipoPorTexto(tit), hora });
  }
  return unicos(eventos);
}

function unicos(lista) {
  const vistos = new Set();
  return lista.filter(e => { const k = e.data + '|' + e.fim + '|' + semAcento(e.titulo); if (vistos.has(k)) return false; vistos.add(k); return true; })
    .sort((a, b) => a.data.localeCompare(b.data));
}

// PDF -> linhas de texto (agrupando os pedaços que estão na mesma altura)
export async function textoDoPdf(arquivo) {
  const pdfjs = await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs';
  const pdf = await pdfjs.getDocument({ data: await arquivo.arrayBuffer() }).promise;
  const saida = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const pg = await pdf.getPage(p), tc = await pg.getTextContent();
    const linhas = [];
    for (const it of tc.items) {
      if (!it.str || !it.str.trim()) continue;
      const y = it.transform[5], x = it.transform[4];
      let l = linhas.find(l => Math.abs(l.y - y) < 3);
      if (!l) { l = { y, partes: [] }; linhas.push(l); }
      l.partes.push({ x, s: it.str });
    }
    linhas.sort((a, b) => b.y - a.y).forEach(l => saida.push(l.partes.sort((a, b) => a.x - b.x).map(q => q.s).join('  ')));
  }
  return saida.join('\n');
}

export async function lerArquivo(arquivo, anoPadrao) {
  const nome = arquivo.name.toLowerCase();
  if (nome.endsWith('.ics')) return lerIcs(await arquivo.text());
  if (nome.endsWith('.pdf') || arquivo.type === 'application/pdf') return lerTexto(await textoDoPdf(arquivo), anoPadrao);
  if (/\.(png|jpe?g|webp|heic)$/.test(nome)) throw new Error('foto não dá pra ler aqui. mande a foto pro Claude que ele devolve o texto pra colar.');
  if (/\.(xlsx?|docx?)$/.test(nome)) throw new Error('salve como PDF ou .csv (ou copie e cole o texto) e tente de novo.');
  const t = await arquivo.text();
  return /BEGIN:VCALENDAR/.test(t) ? lerIcs(t) : lerTexto(t, anoPadrao);
}

export { MESES };
