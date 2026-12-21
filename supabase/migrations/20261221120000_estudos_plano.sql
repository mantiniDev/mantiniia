-- Estudos (plano de estudos para concursos): planos, disciplinas do edital, tópicos com revisão espaçada,
-- sessões de estudo (cronômetro/lançamento) e simulados.
alter table public.acessos drop constraint acessos_sistema_check;
alter table public.acessos add constraint acessos_sistema_check check (sistema in ('in_clock', 'processos', 'clientes', 'lgpd', 'estudos'));

create table public.estudo_planos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null check (length(trim(nome)) > 0),
  banca text,
  cargo text,
  data_prova date,
  horas_semana numeric(5,1) not null default 20 check (horas_semana >= 0 and horas_semana <= 120),
  dias_semana int[] not null default '{1,2,3,4,5,6}',           -- 0 = domingo … 6 = sábado
  observacoes text,
  arquivado boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index estudo_planos_user_idx on public.estudo_planos(user_id, created_at);

create table public.estudo_disciplinas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  plano_id uuid not null references public.estudo_planos(id) on delete cascade,
  nome text not null check (length(trim(nome)) > 0),
  bloco text,                                                    -- ex.: Conhecimentos gerais / específicos
  peso numeric(4,1) not null default 1 check (peso > 0 and peso <= 10),
  questoes int check (questoes is null or questoes >= 0),        -- itens na prova
  ordem int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index estudo_disciplinas_plano_idx on public.estudo_disciplinas(plano_id, ordem);

create table public.estudo_topicos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  disciplina_id uuid not null references public.estudo_disciplinas(id) on delete cascade,
  titulo text not null check (length(trim(titulo)) > 0),
  numero text,                                                   -- numeração do edital (1, 2.1…)
  ordem int not null default 0,
  status text not null default 'pendente' check (status in ('pendente', 'estudando', 'visto')),
  dominio int not null default 0 check (dominio between 0 and 5), -- autoavaliação 0 a 5
  estudado_em date,
  revisao_n int not null default 0,
  proxima_revisao date,
  notas text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index estudo_topicos_disc_idx on public.estudo_topicos(disciplina_id, ordem);
create index estudo_topicos_rev_idx on public.estudo_topicos(user_id, proxima_revisao);

create table public.estudo_sessoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  plano_id uuid not null references public.estudo_planos(id) on delete cascade,
  disciplina_id uuid references public.estudo_disciplinas(id) on delete set null,
  topico_id uuid references public.estudo_topicos(id) on delete set null,
  data date not null default current_date,
  minutos int not null check (minutos > 0 and minutos <= 1440),
  tipo text not null default 'teoria' check (tipo in ('teoria', 'questoes', 'revisao', 'lei', 'video', 'simulado')),
  questoes int check (questoes is null or questoes >= 0),
  acertos int check (acertos is null or acertos >= 0),
  obs text,
  created_at timestamptz not null default now(),
  check (acertos is null or questoes is null or acertos <= questoes)
);
create index estudo_sessoes_plano_idx on public.estudo_sessoes(plano_id, data);

create table public.estudo_simulados (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  plano_id uuid not null references public.estudo_planos(id) on delete cascade,
  data date not null default current_date,
  nome text not null check (length(trim(nome)) > 0),
  total int not null check (total > 0),
  certas int not null default 0 check (certas >= 0),
  erradas int not null default 0 check (erradas >= 0),
  minutos int check (minutos is null or minutos > 0),
  por_disciplina jsonb not null default '[]',                    -- [{disciplina_id, nome, total, certas, erradas}]
  obs text,
  created_at timestamptz not null default now(),
  check (certas + erradas <= total)
);
create index estudo_simulados_plano_idx on public.estudo_simulados(plano_id, data);

do $$
declare t text;
begin
  foreach t in array array['estudo_planos', 'estudo_disciplinas', 'estudo_topicos', 'estudo_sessoes', 'estudo_simulados'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "dono lê" on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create policy "dono cria" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "dono altera" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "dono apaga" on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create policy "precisa de acesso ao sistema" on public.%I as restrictive for all to authenticated using (public.tem_acesso(''estudos'')) with check (public.tem_acesso(''estudos''))', t);
  end loop;
end $$;

-- vínculos sempre com registros do mesmo usuário; updated_at automático
create or replace function public.estudos_confere_dono() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'estudo_disciplinas' then
    if not exists (select 1 from public.estudo_planos p where p.id = new.plano_id and p.user_id = new.user_id) then raise exception 'plano inválido'; end if;
  elsif tg_table_name = 'estudo_topicos' then
    if not exists (select 1 from public.estudo_disciplinas d where d.id = new.disciplina_id and d.user_id = new.user_id) then raise exception 'disciplina inválida'; end if;
  elsif tg_table_name in ('estudo_sessoes', 'estudo_simulados') then
    if not exists (select 1 from public.estudo_planos p where p.id = new.plano_id and p.user_id = new.user_id) then raise exception 'plano inválido'; end if;
    if tg_table_name = 'estudo_sessoes' then
      if new.disciplina_id is not null and not exists (select 1 from public.estudo_disciplinas d where d.id = new.disciplina_id and d.user_id = new.user_id and d.plano_id = new.plano_id) then raise exception 'disciplina inválida'; end if;
      if new.topico_id is not null and not exists (select 1 from public.estudo_topicos t where t.id = new.topico_id and t.user_id = new.user_id) then raise exception 'tópico inválido'; end if;
      return new;
    end if;
    return new;
  end if;
  new.updated_at := now();
  return new;
end $$;
revoke execute on function public.estudos_confere_dono() from public, anon, authenticated;
create trigger estudo_planos_dono before insert or update on public.estudo_planos for each row execute function public.estudos_confere_dono();
create trigger estudo_disciplinas_dono before insert or update on public.estudo_disciplinas for each row execute function public.estudos_confere_dono();
create trigger estudo_topicos_dono before insert or update on public.estudo_topicos for each row execute function public.estudos_confere_dono();
create trigger estudo_sessoes_dono before insert or update on public.estudo_sessoes for each row execute function public.estudos_confere_dono();
create trigger estudo_simulados_dono before insert or update on public.estudo_simulados for each row execute function public.estudos_confere_dono();
