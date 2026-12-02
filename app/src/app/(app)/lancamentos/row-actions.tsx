"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { baixarLancamento, marcarComoPago, excluirLancamento, type LancamentoFormState } from "./actions";
import { LancamentoForm } from "./lancamento-form";
import type { Lancamento } from "@/lib/types";
import { addDaysISO, formatBRL, todayISO } from "@/lib/format";

const initialState: LancamentoFormState = { error: null };
const inputCls =
  "w-full rounded-lg bg-surface-2 border border-border px-3 py-2 text-sm outline-none focus:border-brand-amber";

function BaixaForm({ lancamento, onDone }: { lancamento: Lancamento; onDone: () => void }) {
  const recebe = lancamento.tipo === "receita";
  const action = baixarLancamento.bind(null, lancamento.id);
  const [state, formAction, pending] = useActionState(action, initialState);

  const [valor, setValor] = useState(String(lancamento.valor));
  const [data, setData] = useState(todayISO());
  const [criarSaldo, setCriarSaldo] = useState(true);
  const [vencimento, setVencimento] = useState("");

  useEffect(() => {
    if (state.ok) onDone();
  }, [state.ok, onDone]);

  const valorNum = Number(valor.replace(",", "."));
  const valido = Number.isFinite(valorNum) && valorNum > 0;
  const saldo = valido ? (Math.round(lancamento.valor * 100) - Math.round(valorNum * 100)) / 100 : 0;
  const temSaldo = saldo > 0;
  // Sem vencimento digitado, sugere 10 dias depois da data da baixa
  const vencimentoEfetivo = vencimento || (data ? addDaysISO(data, 10) : "");
  const origem = lancamento.nfe_id ? "da nota" : "da conta";

  return (
    <form action={formAction} className="space-y-3">
      <p className="text-xs text-muted">
        Valor {origem}: <span className="text-foreground">{formatBRL(lancamento.valor)}</span>. Informe quanto{" "}
        {recebe ? "entrou" : "foi pago"} de fato.
      </p>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-muted mb-1">{recebe ? "Valor recebido (R$) *" : "Valor pago (R$) *"}</label>
          <input
            name="valor_baixa"
            type="number"
            step="0.01"
            min="0.01"
            max={lancamento.valor}
            required
            autoFocus
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-xs text-muted mb-1">{recebe ? "Data do recebimento *" : "Data do pagamento *"}</label>
          <input
            name="data_baixa"
            type="date"
            required
            value={data}
            onChange={(e) => setData(e.target.value)}
            className={inputCls}
          />
        </div>
      </div>

      {temSaldo && (
        <div className="rounded-lg border border-border bg-surface-2/40 p-3 space-y-2">
          <p className="text-sm">
            Faltam <span className="font-semibold text-brand-amber">{formatBRL(saldo)}</span> {origem}.
          </p>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              name="criar_saldo"
              checked={criarSaldo}
              onChange={(e) => setCriarSaldo(e.target.checked)}
              className="accent-[#f2cb05]"
            />
            Criar uma parcela para o saldo
          </label>

          {criarSaldo ? (
            <div>
              <label className="block text-xs text-muted mb-1">Vencimento da parcela do saldo *</label>
              <input
                name="vencimento_saldo"
                type="date"
                required
                value={vencimentoEfetivo}
                onChange={(e) => setVencimento(e.target.value)}
                className={inputCls}
              />
              <p className="text-[11px] text-muted mt-1">Sugerido: 10 dias depois da data da baixa.</p>
            </div>
          ) : (
            <p className="text-[11px] text-muted">
              Sem a parcela, a diferença de {formatBRL(saldo)} não será cobrada: esta conta passa a valer{" "}
              {formatBRL(valorNum)}.
            </p>
          )}
        </div>
      )}

      {state.error && <p className="text-sm text-danger">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-brand-yellow text-[#1a1200] font-medium py-2.5 text-sm hover:brightness-105 disabled:opacity-60 transition"
      >
        {pending
          ? "Salvando..."
          : temSaldo && criarSaldo
            ? "Dar baixa e criar parcela do saldo"
            : recebe
              ? "Confirmar recebimento"
              : "Confirmar pagamento"}
      </button>
    </form>
  );
}

export function RowActions({ lancamento }: { lancamento: Lancamento }) {
  const [editing, setEditing] = useState(false);
  const [baixando, setBaixando] = useState(false);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const isSettled = lancamento.status === "pago" || lancamento.status === "recebido";

  async function aoClicarBaixa() {
    // Repasse PF <-> PJ e um par de lancamentos: nao se divide, entao segue com o clique direto
    if (lancamento.categoria === "repasse_pf_pj") {
      setBusy(true);
      await marcarComoPago(lancamento.id);
      setBusy(false);
      router.refresh();
      return;
    }
    setBaixando(true);
  }

  return (
    <>
      <div className="flex items-center justify-end gap-1.5">
        {!isSettled && (
          <button
            disabled={busy}
            onClick={aoClicarBaixa}
            className="text-xs px-2 py-1 rounded-md bg-brand-lime/15 text-brand-lime hover:brightness-110"
          >
            {lancamento.tipo === "receita" ? "Marcar recebido" : "Marcar pago"}
          </button>
        )}
        <button
          onClick={() => setEditing(true)}
          className="text-xs px-2 py-1 rounded-md bg-surface-2 text-muted hover:text-foreground"
        >
          Editar
        </button>
        <button
          disabled={busy}
          onClick={async () => {
            if (!confirm("Excluir este lançamento?")) return;
            setBusy(true);
            await excluirLancamento(lancamento.id);
            setBusy(false);
            router.refresh();
          }}
          className="text-xs px-2 py-1 rounded-md bg-danger/10 text-danger hover:brightness-110"
        >
          Excluir
        </button>
      </div>

      {baixando && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-surface border border-border rounded-xl p-6 w-full max-w-sm max-h-[90vh] overflow-y-auto scrollbar-thin">
            <div className="flex items-start justify-between mb-4 gap-3">
              <div className="min-w-0">
                <h2 className="text-base font-semibold">Dar baixa</h2>
                <p className="text-xs text-muted truncate">{lancamento.descricao}</p>
              </div>
              <button onClick={() => setBaixando(false)} className="text-muted hover:text-foreground text-xl leading-none">
                ×
              </button>
            </div>
            <BaixaForm
              lancamento={lancamento}
              onDone={() => {
                setBaixando(false);
                router.refresh();
              }}
            />
          </div>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-surface border border-border rounded-xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto scrollbar-thin">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold">Editar lançamento</h2>
              <button onClick={() => setEditing(false)} className="text-muted hover:text-foreground text-xl leading-none">
                ×
              </button>
            </div>
            <LancamentoForm
              existing={lancamento}
              onDone={() => {
                setEditing(false);
                router.refresh();
              }}
            />
          </div>
        </div>
      )}
    </>
  );
}
