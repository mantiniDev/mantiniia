-- Estudos: materiais de estudo (links públicos: leis, decretos, resoluções, guias…) por disciplina/tópico.
create table public.estudo_materiais (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  plano_id uuid not null references public.estudo_planos(id) on delete cascade,
  disciplina_id uuid references public.estudo_disciplinas(id) on delete set null,
  topico_id uuid references public.estudo_topicos(id) on delete set null,
  titulo text not null check (length(trim(titulo)) > 0),
  url text check (url is null or url ~* '^https?://'),
  tipo text not null default 'outro' check (tipo in ('lei', 'decreto', 'norma', 'guia', 'jurisprudencia', 'estrangeira', 'curso', 'outro')),
  descricao text,
  lido boolean not null default false,
  ordem int not null default 0,
  created_at timestamptz not null default now()
);
create index estudo_materiais_plano_idx on public.estudo_materiais(plano_id, ordem);

alter table public.estudo_materiais enable row level security;
create policy "dono lê" on public.estudo_materiais for select to authenticated using ((select auth.uid()) = user_id);
create policy "dono cria" on public.estudo_materiais for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "dono altera" on public.estudo_materiais for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "dono apaga" on public.estudo_materiais for delete to authenticated using ((select auth.uid()) = user_id);
create policy "precisa de acesso ao sistema" on public.estudo_materiais as restrictive for all to authenticated
  using (public.tem_acesso('estudos')) with check (public.tem_acesso('estudos'));

-- Confere que plano, disciplina e tópico são do mesmo usuário (só quando mudam, para não travar os "set null" em cascata).
create or replace function public.estudos_materiais_confere_dono() returns trigger language plpgsql security definer set search_path = '' as $$
declare novo boolean := tg_op = 'INSERT';
begin
  if (novo or new.plano_id is distinct from old.plano_id or new.user_id is distinct from old.user_id)
     and not exists (select 1 from public.estudo_planos p where p.id = new.plano_id and p.user_id = new.user_id) then raise exception 'plano inválido'; end if;
  if new.disciplina_id is not null and (novo or new.disciplina_id is distinct from old.disciplina_id or new.plano_id is distinct from old.plano_id)
     and not exists (select 1 from public.estudo_disciplinas d where d.id = new.disciplina_id and d.plano_id = new.plano_id and d.user_id = new.user_id) then raise exception 'disciplina inválida'; end if;
  if new.topico_id is not null and (novo or new.topico_id is distinct from old.topico_id or new.disciplina_id is distinct from old.disciplina_id)
     and not exists (select 1 from public.estudo_topicos t where t.id = new.topico_id and t.user_id = new.user_id
                     and (new.disciplina_id is null or t.disciplina_id = new.disciplina_id)) then raise exception 'tópico inválido'; end if;
  return new;
end $$;
revoke execute on function public.estudos_materiais_confere_dono() from public, anon, authenticated;
create trigger estudo_materiais_confere before insert or update on public.estudo_materiais
  for each row execute function public.estudos_materiais_confere_dono();
