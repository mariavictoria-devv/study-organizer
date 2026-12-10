// Funções pequenas usadas em todo o sistema.

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isNaN(n) ? null : n; };
export const safeUrl = u => /^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '';
export const low = s => String(s ?? '').toLowerCase();
export const semAcento = s => low(s).normalize('NFD').replace(/[̀-ͯ]/g, '');
export const slug = s => semAcento(s).replace(/[^a-z0-9.]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
export const nota1 = v => v == null || v === '' ? '' : Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
export const DIAS_C = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

// datas sempre como texto "aaaa-mm-dd" (sem fuso horário)
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const deIso = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
export const hojeIso = () => iso(new Date());
export const somaDias = (s, n) => { const d = deIso(s); d.setDate(d.getDate() + n); return iso(d); };
export const dataBR = s => { if (!s) return ''; const [y, m, d] = String(s).split('-'); return `${d}/${m}/${y}`; };
export const dataCurta = s => { if (!s) return ''; const [, m, d] = String(s).split('-'); return `${d}/${m}`; };
export const dataLonga = s => { if (!s) return ''; const d = deIso(s); return `${d.getDate()} de ${MESES[d.getMonth()]}`; };
export const diaSemana = s => DIAS[deIso(s).getDay()];
export const diasAte = s => Math.round((deIso(s) - deIso(hojeIso())) / 864e5);
export const quando = ts => {
  const d = new Date(ts), h = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const dia = iso(d), hoje = hojeIso();
  if (dia === hoje) return 'hoje · ' + h;
  if (dia === somaDias(hoje, -1)) return 'ontem · ' + h;
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' · ' + h;
};
// segunda-feira da semana da data
export const inicioSemana = s => { const d = deIso(s), w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return iso(d); };

export function toast(msg) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2800);
}

export async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); return true; }
  catch (e) {
    const ta = document.createElement('textarea'); ta.value = texto; document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (x) {}
    ta.remove(); return ok;
  }
}

// janelinha (modal)
export function modal(html, { onOpen, largura, aoFechar } = {}) {
  const bg = document.createElement('div');
  bg.className = 'mdl';
  bg.innerHTML = `<div class="box" role="dialog" aria-modal="true" ${largura ? `style="width:min(${largura}px,100%)"` : ''}>${html}</div>`;
  document.body.appendChild(bg);
  document.body.classList.add('travado');
  const fechar = () => {
    if (!bg.isConnected) return;
    bg.remove(); document.removeEventListener('keydown', k);
    if (!document.querySelector('.mdl')) document.body.classList.remove('travado');
    aoFechar && aoFechar();
  };
  const k = e => { if (e.key === 'Escape' && document.querySelector('.mdl:last-of-type') === bg) fechar(); };
  document.addEventListener('keydown', k);
  let desceu = null;
  bg.addEventListener('mousedown', e => { desceu = e.target; });
  bg.addEventListener('click', e => { if ((e.target === bg && desceu === bg) || e.target.closest('[data-fechar]')) fechar(); });
  onOpen && onOpen(bg.querySelector('.box'), fechar);
  return fechar;
}

// botão que pede um segundo clique pra confirmar
export const conf2 = (btn, txt = 'certeza?') => {
  if (btn.dataset.ok) return true;
  btn.dataset.ok = 1; const o = btn.innerHTML; btn.textContent = txt;
  setTimeout(() => { if (btn.isConnected) { delete btn.dataset.ok; btn.innerHTML = o; } }, 3000);
  return false;
};

export function baixar(nome, conteudo, tipo) {
  const u = URL.createObjectURL(new Blob([conteudo], { type: tipo })), a = document.createElement('a');
  a.href = u; a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000);
}

export const tamanho = b => !b ? '' : b < 1024 * 1024 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (b / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' MB';

export const msgErro = e => {
  const m = String(e?.message || e || '');
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'sem conexão com o servidor. tente de novo.';
  if (/Invalid login credentials/i.test(m)) return 'e-mail ou senha incorretos.';
  if (/Email not confirmed/i.test(m)) return 'confirme seu e-mail pelo link que enviamos antes de entrar.';
  if (/User already registered/i.test(m)) return 'esse e-mail já tem conta. é só entrar.';
  if (/Password should be/i.test(m)) return 'a senha precisa ter pelo menos 6 caracteres.';
  if (/row-level security|violates|permission denied/i.test(m)) return 'só quem criou pode mexer nisso.';
  if (/exceeded the maximum allowed size|Payload too large/i.test(m)) return 'arquivo grande demais (máximo 50 MB).';
  if (/Bucket not found/i.test(m)) return 'falta rodar o arquivo supabase/estudos.sql no Supabase.';
  return m.replace(/^.*?ERROR:\s*/, '') || 'algo deu errado.';
};
