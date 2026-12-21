-- Estudos: banco de questões (provas certo/errado importadas do PDF + gabarito) e respostas dos simulados.
-- As questões ficam só no banco, por usuário (nunca no repositório, que é público).
create table public.estudo_provas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  plano_id uuid not null references public.estudo_planos(id) on delete cascade,
  nome text not null check (length(trim(nome)) > 0),
  banca text,
  ano int check (ano is null or ano between 1980 and 2100),
  arquivo text,                                                  -- nome do PDF do caderno
  created_at timestamptz not null default now()
);
create index estudo_provas_plano_idx on public.estudo_provas(plano_id, created_at);

create table public.estudo_textos (                              -- textos de apoio ("Texto CB1A1")
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  prova_id uuid not null references public.estudo_provas(id) on delete cascade,
  rotulo text,
  texto text not null
);
create index estudo_textos_prova_idx on public.estudo_textos(prova_id);

create table public.estudo_itens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  prova_id uuid not null references public.estudo_provas(id) on delete cascade,
  numero int not null check (numero > 0),
  bloco text,                                                    -- ex.: Conhecimentos básicos
  comando text,                                                  -- "Com relação a…, julgue os itens…"
  texto_id uuid references public.estudo_textos(id) on delete set null,
  enunciado text not null check (length(trim(enunciado)) > 0),
  gabarito text check (gabarito is null or gabarito in ('C', 'E', 'X')),   -- X = anulado
  disciplina_id uuid references public.estudo_disciplinas(id) on delete set null,
  topico_id uuid references public.estudo_topicos(id) on delete set null,
  unique (prova_id, numero)
);
create index estudo_itens_disc_idx on public.estudo_itens(disciplina_id);

create table public.estudo_respostas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  item_id uuid not null references public.estudo_itens(id) on delete cascade,
  simulado_id uuid references public.estudo_simulados(id) on delete cascade,
  resposta text check (resposta is null or resposta in ('C', 'E')),   -- null = em branco
  correta boolean,                                                     -- null = em branco ou anulado
  respondido_em timestamptz not null default now()
);
create index estudo_respostas_item_idx on public.estudo_respostas(item_id, respondido_em);
create index estudo_respostas_sim_idx on public.estudo_respostas(simulado_id);

alter table public.estudo_simulados add column origem text not null default 'manual' check (origem in ('manual', 'questoes'));

do $$
declare t text;
begin
  foreach t in array array['estudo_provas', 'estudo_textos', 'estudo_itens', 'estudo_respostas'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "dono lê" on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create policy "dono cria" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "dono altera" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "dono apaga" on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create policy "precisa de acesso ao sistema" on public.%I as restrictive for all to authenticated using (public.tem_acesso(''estudos'')) with check (public.tem_acesso(''estudos''))', t);
  end loop;
end $$;

create or replace function public.estudos_questoes_confere_dono() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'estudo_provas' then
    if not exists (select 1 from public.estudo_planos p where p.id = new.plano_id and p.user_id = new.user_id) then raise exception 'plano inválido'; end if;
  elsif tg_table_name = 'estudo_textos' then
    if not exists (select 1 from public.estudo_provas p where p.id = new.prova_id and p.user_id = new.user_id) then raise exception 'prova inválida'; end if;
  elsif tg_table_name = 'estudo_itens' then
    if not exists (select 1 from public.estudo_provas p where p.id = new.prova_id and p.user_id = new.user_id) then raise exception 'prova inválida'; end if;
    if new.texto_id is not null and not exists (select 1 from public.estudo_textos x where x.id = new.texto_id and x.prova_id = new.prova_id) then raise exception 'texto inválido'; end if;
    if new.disciplina_id is not null and not exists (select 1 from public.estudo_disciplinas d join public.estudo_provas p on p.plano_id = d.plano_id
        where d.id = new.disciplina_id and p.id = new.prova_id and d.user_id = new.user_id) then raise exception 'disciplina inválida'; end if;
    if new.topico_id is not null and not exists (select 1 from public.estudo_topicos t where t.id = new.topico_id and t.user_id = new.user_id) then raise exception 'tópico inválido'; end if;
  elsif tg_table_name = 'estudo_respostas' then
    if not exists (select 1 from public.estudo_itens i where i.id = new.item_id and i.user_id = new.user_id) then raise exception 'item inválido'; end if;
    if new.simulado_id is not null and not exists (select 1 from public.estudo_simulados s where s.id = new.simulado_id and s.user_id = new.user_id) then raise exception 'simulado inválido'; end if;
  end if;
  return new;
end $$;
revoke execute on function public.estudos_questoes_confere_dono() from public, anon, authenticated;
create trigger estudo_provas_dono before insert or update on public.estudo_provas for each row execute function public.estudos_questoes_confere_dono();
create trigger estudo_textos_dono before insert or update on public.estudo_textos for each row execute function public.estudos_questoes_confere_dono();
create trigger estudo_itens_dono before insert or update on public.estudo_itens for each row execute function public.estudos_questoes_confere_dono();
create trigger estudo_respostas_dono before insert or update on public.estudo_respostas for each row execute function public.estudos_questoes_confere_dono();
