import type { Lancamento, Resultado } from "@conciliador/core";

type Linha = { chave: string; data: string; entrada?: Lancamento; vendas: Lancamento[]; situacao: string; ok: boolean };

/** Banco de um lado, vendas do outro. O que não casou aparece como um buraco na linha. */
export function Livro({ resultado }: { resultado: Resultado }) {
  const linhas = montar(resultado);
  const pendentes = linhas.filter((l) => !l.ok).length;

  return (
    <section aria-label="Resultado">
      <h2>{frase(pendentes)}</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Entrou no banco</th>
            <th scope="col">Situação</th>
            <th scope="col">Vendas</th>
          </tr>
        </thead>
        <tbody>
          {linhas.map((l) => (
            <tr key={l.chave} className={l.ok ? undefined : "pendente"}>
              <td>{l.entrada && <Item lancamento={l.entrada} />}</td>
              <td className="situacao">{l.situacao}</td>
              <td>
                {l.vendas.map((v, i) => (
                  <Item key={i} lancamento={v} mostrarId />
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Item({ lancamento: l, mostrarId = false }: { lancamento: Lancamento; mostrarId?: boolean }) {
  const [, mes, dia] = l.data.split("-");
  return (
    <div className="item">
      <time dateTime={l.data}>
        {dia}/{mes}
      </time>
      <span className="descricao">{[mostrarId && l.id, l.descricao].filter(Boolean).join(" ") || "Sem descrição"}</span>
      <span className="valor">{(l.centavos / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
    </div>
  );
}

function montar(r: Resultado): Linha[] {
  const sozinha = (entrada: Lancamento, situacao: string, chave: string): Linha => ({
    chave, data: entrada.data, entrada, vendas: [], situacao, ok: false,
  });
  return [
    ...r.pares.map((p, i): Linha => ({
      chave: `par-${i}`, data: p.entrada.data, entrada: p.entrada, vendas: p.vendas, situacao: p.regra, ok: true,
    })),
    ...r.ambiguas.map((e, i) => sozinha(e, "mais de uma combinação possível", `ambigua-${i}`)),
    ...r.entradasSemVenda.map((e, i) => sozinha(e, "sem venda", `entrada-${i}`)),
    ...r.vendasSemEntrada.map((v, i): Linha => ({
      chave: `venda-${i}`, data: v.data, vendas: [v], situacao: "não caiu", ok: false,
    })),
  ].sort((a, b) => a.data.localeCompare(b.data));
}

function frase(pendentes: number): string {
  if (pendentes === 0) return "Tudo bateu.";
  return pendentes === 1 ? "Falta resolver 1 linha." : `Falta resolver ${pendentes} linhas.`;
}
