-- =====================================================================
-- Estudos · sistema compartilhado de organização da faculdade
-- Rode UMA vez no Supabase: SQL Editor -> New query -> cole tudo -> Run.
-- Pode rodar de novo sem problema (não apaga nada).
--
-- Como funciona:
--  * fac_espacos  = o "espaço" das duas (uma cria, a outra entra com o código)
--  * fac_membros  = quem faz parte de cada espaço
--  * fac_itens    = tudo o que vocês cadastram (cursos, matérias, notas,
--                   materiais, resumos, anotações, horários, estudos,
--                   presenças, eventos do calendário e mensagens do mural)
--  * bucket "faculdade" = os arquivos (provas, slides, PDFs...)
--
-- Regra de segurança: quem é do espaço VÊ tudo do espaço,
-- mas só EDITA ou APAGA o que ela mesma criou.
-- =====================================================================

create table if not exists public.fac_espacos (
  id uuid primary key default gen_random_uuid(),
  nome text not null default 'Estudos',
  codigo text not null unique default upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6)),
  criado_em timestamptz not null default now()
);

create table if not exists public.fac_membros (
  espaco uuid not null references public.fac_espacos(id) on delete cascade,
  usuario uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null default '',
  entrou_em timestamptz not null default now(),
  primary key (espaco, usuario)
);

create table if not exists public.fac_itens (
  id uuid primary key default gen_random_uuid(),
  espaco uuid not null references public.fac_espacos(id) on delete cascade,
  dono uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tipo text not null,
  dados jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists fac_itens_espaco_tipo on public.fac_itens (espaco, tipo);

-- a pessoa logada faz parte desse espaço?
create or replace function public.fac_membro(e uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.fac_membros where espaco = e and usuario = auth.uid());
$$;
create or replace function public.fac_membro_txt(e text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.fac_membros where espaco::text = e and usuario = auth.uid());
$$;

alter table public.fac_espacos enable row level security;
alter table public.fac_membros enable row level security;
alter table public.fac_itens enable row level security;

drop policy if exists "ver meu espaço" on public.fac_espacos;
create policy "ver meu espaço" on public.fac_espacos for select to authenticated using (public.fac_membro(id));
drop policy if exists "renomear meu espaço" on public.fac_espacos;
create policy "renomear meu espaço" on public.fac_espacos for update to authenticated using (public.fac_membro(id)) with check (public.fac_membro(id));

drop policy if exists "ver membros" on public.fac_membros;
create policy "ver membros" on public.fac_membros for select to authenticated using (public.fac_membro(espaco));
drop policy if exists "mudar meu nome" on public.fac_membros;
create policy "mudar meu nome" on public.fac_membros for update to authenticated using (usuario = auth.uid()) with check (usuario = auth.uid());
drop policy if exists "sair do espaço" on public.fac_membros;
create policy "sair do espaço" on public.fac_membros for delete to authenticated using (usuario = auth.uid());

drop policy if exists "ver itens" on public.fac_itens;
create policy "ver itens" on public.fac_itens for select to authenticated using (public.fac_membro(espaco));
drop policy if exists "criar itens" on public.fac_itens;
create policy "criar itens" on public.fac_itens for insert to authenticated with check (dono = auth.uid() and public.fac_membro(espaco));
drop policy if exists "editar meus itens" on public.fac_itens;
create policy "editar meus itens" on public.fac_itens for update to authenticated using (dono = auth.uid()) with check (dono = auth.uid() and public.fac_membro(espaco));
drop policy if exists "apagar meus itens" on public.fac_itens;
create policy "apagar meus itens" on public.fac_itens for delete to authenticated using (dono = auth.uid());

grant select, update on public.fac_espacos to authenticated;
grant select, update, delete on public.fac_membros to authenticated;
grant select, insert, update, delete on public.fac_itens to authenticated;

-- criar o espaço (quem cria já entra nele)
create or replace function public.fac_criar_espaco(p_nome text, p_meu_nome text) returns uuid
language plpgsql security definer set search_path = public as $$
declare novo uuid;
begin
  if auth.uid() is null then raise exception 'faça login primeiro'; end if;
  insert into public.fac_espacos (nome) values (coalesce(nullif(trim(p_nome), ''), 'Estudos')) returning id into novo;
  insert into public.fac_membros (espaco, usuario, nome) values (novo, auth.uid(), coalesce(trim(p_meu_nome), ''));
  return novo;
end $$;

-- entrar no espaço da outra com o código
create or replace function public.fac_entrar_espaco(p_codigo text, p_meu_nome text) returns uuid
language plpgsql security definer set search_path = public as $$
declare alvo uuid;
begin
  if auth.uid() is null then raise exception 'faça login primeiro'; end if;
  select id into alvo from public.fac_espacos where codigo = upper(trim(p_codigo));
  if alvo is null then raise exception 'código não encontrado. confira com quem criou o espaço.'; end if;
  if (select count(*) from public.fac_membros where espaco = alvo) >= 8 then raise exception 'esse espaço já está cheio.'; end if;
  insert into public.fac_membros (espaco, usuario, nome) values (alvo, auth.uid(), coalesce(trim(p_meu_nome), ''))
  on conflict (espaco, usuario) do update set nome = excluded.nome;
  return alvo;
end $$;

grant execute on function public.fac_criar_espaco(text, text) to authenticated;
grant execute on function public.fac_entrar_espaco(text, text) to authenticated;
grant execute on function public.fac_membro(uuid) to authenticated;
grant execute on function public.fac_membro_txt(text) to authenticated;

-- ---------------------------------------------------------------------
-- Arquivos (provas corrigidas, slides, PDFs...). Até 50 MB por arquivo.
-- Caminho: <espaço>/<pessoa>/<arquivo>
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('faculdade', 'faculdade', false, 52428800)
on conflict (id) do nothing;

drop policy if exists "fac ver arquivos" on storage.objects;
create policy "fac ver arquivos" on storage.objects for select to authenticated
  using (bucket_id = 'faculdade' and public.fac_membro_txt((storage.foldername(name))[1]));
drop policy if exists "fac enviar arquivos" on storage.objects;
create policy "fac enviar arquivos" on storage.objects for insert to authenticated
  with check (bucket_id = 'faculdade' and (storage.foldername(name))[2] = auth.uid()::text and public.fac_membro_txt((storage.foldername(name))[1]));
drop policy if exists "fac apagar arquivos" on storage.objects;
create policy "fac apagar arquivos" on storage.objects for delete to authenticated
  using (bucket_id = 'faculdade' and (storage.foldername(name))[2] = auth.uid()::text);

-- ---------------------------------------------------------------------
-- Tempo real: o mural e as mudanças da outra aparecem sem recarregar
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'fac_itens') then
    alter publication supabase_realtime add table public.fac_itens;
  end if;
end $$;
