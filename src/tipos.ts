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
  /** Entradas que fecham com mais de uma combinação de vendas. */
  ambiguas: Lancamento[];
  entradasSemVenda: Lancamento[];
  vendasSemEntrada: Lancamento[];
};
