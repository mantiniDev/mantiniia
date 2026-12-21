-- Estudos: os gatilhos de "mesmo dono" passam a conferir só os vínculos novos ou alterados (e não nulos).
-- Antes, a exclusão em cascata (plano → disciplinas → itens com "set null") disparava a conferência de um
-- registro-pai que já tinha sido apagado na mesma operação e travava a exclusão do plano ou da conta.
create or replace function public.estudos_confere_dono() returns trigger language plpgsql security definer set search_path = '' as $$
declare novo boolean := tg_op = 'INSERT';
begin
  if tg_table_name = 'estudo_disciplinas' then
    if (novo or new.plano_id is distinct from old.plano_id) and not exists (select 1 from public.estudo_planos p where p.id = new.plano_id and p.user_id = new.user_id) then raise exception 'plano inválido'; end if;
  elsif tg_table_name = 'estudo_topicos' then
    if (novo or new.disciplina_id is distinct from old.disciplina_id) and not exists (select 1 from public.estudo_disciplinas d where d.id = new.disciplina_id and d.user_id = new.user_id) then raise exception 'disciplina inválida'; end if;
  elsif tg_table_name in ('estudo_sessoes', 'estudo_simulados') then
    if (novo or new.plano_id is distinct from old.plano_id) and not exists (select 1 from public.estudo_planos p where p.id = new.plano_id and p.user_id = new.user_id) then raise exception 'plano inválido'; end if;
    if tg_table_name = 'estudo_sessoes' then
      if new.disciplina_id is not null and (novo or new.disciplina_id is distinct from old.disciplina_id)
         and not exists (select 1 from public.estudo_disciplinas d where d.id = new.disciplina_id and d.user_id = new.user_id and d.plano_id = new.plano_id) then raise exception 'disciplina inválida'; end if;
      if new.topico_id is not null and (novo or new.topico_id is distinct from old.topico_id)
         and not exists (select 1 from public.estudo_topicos t where t.id = new.topico_id and t.user_id = new.user_id) then raise exception 'tópico inválido'; end if;
    end if;
    return new;
  end if;
  new.updated_at := now();
  return new;
end $$;

create or replace function public.estudos_questoes_confere_dono() returns trigger language plpgsql security definer set search_path = '' as $$
declare novo boolean := tg_op = 'INSERT';
begin
  if tg_table_name = 'estudo_provas' then
    if (novo or new.plano_id is distinct from old.plano_id) and not exists (select 1 from public.estudo_planos p where p.id = new.plano_id and p.user_id = new.user_id) then raise exception 'plano inválido'; end if;
  elsif tg_table_name = 'estudo_textos' then
    if (novo or new.prova_id is distinct from old.prova_id) and not exists (select 1 from public.estudo_provas p where p.id = new.prova_id and p.user_id = new.user_id) then raise exception 'prova inválida'; end if;
  elsif tg_table_name = 'estudo_itens' then
    if (novo or new.prova_id is distinct from old.prova_id) and not exists (select 1 from public.estudo_provas p where p.id = new.prova_id and p.user_id = new.user_id) then raise exception 'prova inválida'; end if;
    if new.texto_id is not null and (novo or new.texto_id is distinct from old.texto_id)
       and not exists (select 1 from public.estudo_textos x where x.id = new.texto_id and x.prova_id = new.prova_id) then raise exception 'texto inválido'; end if;
    if new.disciplina_id is not null and (novo or new.disciplina_id is distinct from old.disciplina_id)
       and not exists (select 1 from public.estudo_disciplinas d join public.estudo_provas p on p.plano_id = d.plano_id
                       where d.id = new.disciplina_id and p.id = new.prova_id and d.user_id = new.user_id) then raise exception 'disciplina inválida'; end if;
    if new.topico_id is not null and (novo or new.topico_id is distinct from old.topico_id)
       and not exists (select 1 from public.estudo_topicos t where t.id = new.topico_id and t.user_id = new.user_id) then raise exception 'tópico inválido'; end if;
  elsif tg_table_name = 'estudo_respostas' then
    if (novo or new.item_id is distinct from old.item_id) and not exists (select 1 from public.estudo_itens i where i.id = new.item_id and i.user_id = new.user_id) then raise exception 'item inválido'; end if;
    if new.simulado_id is not null and (novo or new.simulado_id is distinct from old.simulado_id)
       and not exists (select 1 from public.estudo_simulados s where s.id = new.simulado_id and s.user_id = new.user_id) then raise exception 'simulado inválido'; end if;
  end if;
  return new;
end $$;
revoke execute on function public.estudos_confere_dono() from public, anon, authenticated;
revoke execute on function public.estudos_questoes_confere_dono() from public, anon, authenticated;
