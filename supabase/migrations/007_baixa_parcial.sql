-- Master Financiamentos ERP - migration 007
-- Baixa parcial: quando o valor recebido e menor que o da conta, o saldo vira uma nova
-- parcela. Para contas que vieram de uma NFE, cada parcela guarda de qual nota veio
-- (assim editar/excluir a nota continua atingindo todas as parcelas dela).
-- Pode rodar o script inteiro de uma vez e e seguro rodar mais de uma vez.

alter table public.lancamentos
  add column if not exists nfe_id uuid references public.nfes(id) on delete set null;

create index if not exists idx_lancamentos_nfe on public.lancamentos(nfe_id);

-- Liga as contas a receber que ja existem (criadas antes desta coluna) a sua NFE
update public.lancamentos l
set nfe_id = n.id
from public.nfes n
where n.lancamento_id = l.id and l.nfe_id is null;
