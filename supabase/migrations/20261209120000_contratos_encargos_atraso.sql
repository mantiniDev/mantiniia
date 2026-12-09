-- Encargos por atraso nas parcelas do contrato: multa (uma vez) e juros de mora simples, ao mês (pro rata die) ou ao dia.
alter table public.contratos
  add column multa_pct numeric(6,3) not null default 0 check (multa_pct >= 0 and multa_pct <= 100),
  add column juros_pct numeric(8,4) not null default 0 check (juros_pct >= 0 and juros_pct <= 100),
  add column juros_periodo text not null default 'mes' check (juros_periodo in ('mes', 'dia'));
