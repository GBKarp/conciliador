import assert from "node:assert/strict";
import { test } from "node:test";
import { conciliar } from "../src/conciliar.ts";
import type { Lancamento } from "../src/tipos.ts";

const l = (id: string, dia: number, centavos: number): Lancamento => ({
  id,
  data: `2026-03-${String(dia).padStart(2, "0")}`,
  centavos,
  descricao: "",
});
const resumo = (r: ReturnType<typeof conciliar>) =>
  r.pares.map((p) => `${p.entrada.id}=${p.vendas.map((v) => v.id).sort().join("+")}`).sort();
const ids = (ls: Lancamento[]) => ls.map((x) => x.id);

test("valores repetidos casam um a um, respeitando o prazo", () => {
  const r = conciliar([l("e1", 2, 1000), l("e2", 5, 1000)], [l("v1", 5, 1000), l("v2", 1, 1000)]);
  assert.deepEqual(resumo(r), ["e1=v2", "e2=v1"]);
});

test("dinheiro que caiu antes da venda ou fora do prazo não casa", () => {
  const r = conciliar([l("e1", 1, 1000), l("e2", 9, 1000)], [l("v1", 5, 1000)]);
  assert.deepEqual(r.pares, []);
  assert.deepEqual(ids(r.entradasSemVenda), ["e1", "e2"]);
  assert.deepEqual(ids(r.vendasSemEntrada), ["v1"]);
  assert.equal(conciliar([l("e2", 9, 1000)], [l("v1", 5, 1000)], { dias: 4 }).pares.length, 1);
});

test("depósito em lote casa com o total do dia", () => {
  const r = conciliar([l("e", 3, 600)], [l("a", 2, 100), l("b", 2, 200), l("c", 2, 300), l("d", 3, 500)]);
  assert.deepEqual(resumo(r), ["e=a+b+c"]);
  assert.equal(r.pares[0]?.regra, "total do dia");
});

test("soma de parte das vendas só casa quando é a única possível", () => {
  const unica = conciliar([l("e", 3, 300)], [l("a", 2, 100), l("b", 2, 200), l("c", 2, 999)]);
  assert.deepEqual(resumo(unica), ["e=a+b"]);

  const ambigua = conciliar([l("e", 3, 500)], [l("a", 2, 100), l("b", 2, 400), l("c", 2, 200), l("d", 2, 300)]);
  assert.deepEqual(ambigua.pares, []);
  assert.deepEqual(ids(ambigua.ambiguas), ["e"]);
  assert.equal(ambigua.vendasSemEntrada.length, 4);
});

test("saída do banco não entra na conta", () => {
  const r = conciliar([l("s", 2, -1000)], []);
  assert.deepEqual(r, { pares: [], ambiguas: [], entradasSemVenda: [], vendasSemEntrada: [] });
});

test("muitas vendas não travam a busca", () => {
  const vendas = Array.from({ length: 200 }, (_, i) => l(`v${i}`, 2, 1000 + i * 2));
  const inicio = performance.now();
  conciliar([l("e", 3, 50_001)], vendas);
  assert.ok(performance.now() - inicio < 2000);
});

test("vendas grandes também contam no total do dia", () => {
  const vendas = [l("a", 2, 6000), l("b", 2, 4000), l("c", 2, 50_000)];
  assert.equal(conciliar([l("e", 3, 10_000)], vendas).pares[0]?.regra, "soma de vendas");
  const ambigua = conciliar([l("e", 3, 10_000)], [...vendas, l("d", 1, 7000), l("f", 1, 3000), l("g", 1, 90_000)]);
  assert.deepEqual(ids(ambigua.ambiguas), ["e"]);
});

test("milhares de vendas não estouram a pilha", () => {
  const vendas = Array.from({ length: 8000 }, (_, i) => l(`v${i}`, 2, 100));
  const r = conciliar([l("e", 3, 750_050)], vendas);
  assert.deepEqual(ids(r.ambiguas), ["e"]);
});
