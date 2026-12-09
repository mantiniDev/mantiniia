-- Correção monetária das parcelas em atraso (índice do Banco Central: IPCA, INPC ou IGP-M); nulo = sem correção.
alter table public.contratos add column correcao text check (correcao is null or correcao in ('ipca', 'inpc', 'igpm'));
