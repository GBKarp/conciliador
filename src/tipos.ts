export type Lancamento = {
  id: string;
  /** AAAA-MM-DD */
  data: string;
  /** Inteiro, pra não somar dinheiro em ponto flutuante. */
  centavos: number;
  descricao: string;
};

export type Par = {
  entrada: Lancamento;
  vendas: Lancamento[];
  regra: "valor exato" | "total do dia" | "soma de vendas";
};

export type Resultado = {
  pares: Par[];
  /** Entradas com mais de uma combinação possível, ou com vendas demais pra testar todas. */
  ambiguas: Lancamento[];
  entradasSemVenda: Lancamento[];
  vendasSemEntrada: Lancamento[];
};
