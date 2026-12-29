import type { Lancamento, Par, Resultado } from "./tipos.ts";

const DIA = 86_400_000;
const LIMITE_DE_PASSOS = 200_000;
const LIMITE_DE_VENDAS = 1_000; // por combinação, pra recursão não estourar a pilha

export type Opcoes = {
  /** Quantos dias depois da venda o dinheiro ainda pode cair. Padrão: 3. */
  dias?: number;
};

/**
 * Cruza as entradas do extrato com as vendas, da regra mais segura pra menos segura:
 * valor exato, total de um dia e, por fim, soma de algumas vendas.
 */
export function conciliar(extrato: Lancamento[], vendas: Lancamento[], opcoes: Opcoes = {}): Resultado {
  const dias = opcoes.dias ?? 3;
  const entradas = new Set(porData(extrato.filter((l) => l.centavos > 0)));
  const abertas = new Set(porData(vendas));
  const pares: Par[] = [];
  const ambiguas: Lancamento[] = [];

  const casar = (entrada: Lancamento, usadas: Lancamento[], regra: Par["regra"]) => {
    pares.push({ entrada, vendas: usadas, regra });
    entradas.delete(entrada);
    for (const v of usadas) abertas.delete(v);
  };
  const candidatas = (entrada: Lancamento) =>
    [...abertas].filter((v) => v.centavos > 0 && noPrazo(v, entrada, dias));

  for (const [entrada, venda] of valoresExatos([...entradas], [...abertas], dias)) {
    casar(entrada, [venda], "valor exato");
  }

  for (const entrada of [...entradas]) {
    const porDia = Map.groupBy(candidatas(entrada), (v) => v.data);
    const fecham = [...porDia.values()].filter((g) => g.length > 1 && somar(g) === entrada.centavos);
    if (fecham.length === 1) casar(entrada, fecham[0]!, "total do dia");
  }

  for (const entrada of [...entradas]) {
    const { solucoes, completa } = combinacoes(candidatas(entrada), entrada.centavos);
    if (solucoes.length === 1 && completa) casar(entrada, solucoes[0]!, "soma de vendas");
    else if (solucoes.length > 0 || !completa) {
      ambiguas.push(entrada);
      entradas.delete(entrada);
    }
  }

  return { pares, ambiguas, entradasSemVenda: [...entradas], vendasSemEntrada: [...abertas] };
}

/**
 * Pra cada valor, anda nas duas listas em ordem de data. Como o prazo é igual pra
 * todas as vendas, isso casa o maior número possível de pares.
 */
function* valoresExatos(entradas: Lancamento[], vendas: Lancamento[], dias: number) {
  const vendasPorValor = Map.groupBy(vendas, (v) => v.centavos);
  for (const [valor, es] of Map.groupBy(entradas, (e) => e.centavos)) {
    const vs = vendasPorValor.get(valor) ?? [];
    let i = 0;
    let j = 0;
    while (i < es.length && j < vs.length) {
      const entrada = es[i]!;
      const venda = vs[j]!;
      if (noPrazo(venda, entrada, dias)) {
        yield [entrada, venda] as const;
        i++;
        j++;
      } else if (entrada.data < venda.data) i++;
      else j++;
    }
  }
}

/** Procura até duas combinações que somem o alvo. Duas já bastam pra saber que é ambíguo. */
function combinacoes(vendas: Lancamento[], alvo: number) {
  const ordenadas = vendas.toSorted((a, b) => b.centavos - a.centavos);
  const restante = new Array<number>(ordenadas.length + 1).fill(0);
  for (let i = ordenadas.length - 1; i >= 0; i--) restante[i] = restante[i + 1]! + ordenadas[i]!.centavos;

  const solucoes: Lancamento[][] = [];
  const escolhidas: Lancamento[] = [];
  let passos = 0;
  let completa = true;

  const buscar = (i: number, falta: number): void => {
    if (falta === 0) {
      solucoes.push([...escolhidas]);
      return;
    }
    for (let j = i; j < ordenadas.length && falta <= restante[j]!; j++) {
      if (solucoes.length > 1 || !completa) return;
      if (++passos > LIMITE_DE_PASSOS || escolhidas.length >= LIMITE_DE_VENDAS) {
        completa = false;
        return;
      }
      const venda = ordenadas[j]!;
      if (venda.centavos > falta) continue;
      escolhidas.push(venda);
      buscar(j + 1, falta - venda.centavos);
      escolhidas.pop();
    }
  };
  buscar(0, alvo);
  return { solucoes, completa };
}

function noPrazo(venda: Lancamento, entrada: Lancamento, dias: number): boolean {
  const diferenca = (Date.parse(entrada.data) - Date.parse(venda.data)) / DIA;
  return diferenca >= 0 && diferenca <= dias;
}

function porData(ls: Lancamento[]): Lancamento[] {
  return ls.toSorted((a, b) => a.data.localeCompare(b.data));
}

function somar(ls: Lancamento[]): number {
  return ls.reduce((total, l) => total + l.centavos, 0);
}
