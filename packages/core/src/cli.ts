#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { conciliar } from "./conciliar.ts";
import { lerVendas } from "./csv.ts";
import { lerOfx } from "./ofx.ts";
import type { Lancamento, Resultado } from "./tipos.ts";
import { decodificar } from "./valores.ts";

const USO = "Uso: node packages/core/src/cli.ts <extrato.ofx> <vendas.csv> [--dias 3] [--json]";

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { dias: { type: "string", default: "3" }, json: { type: "boolean", default: false } },
  });
  const [ofx, csv] = positionals;
  if (!ofx || !csv || !/^\d+$/.test(values.dias)) throw new Error(USO);

  const abrir = (caminho: string) => decodificar(readFileSync(caminho));
  const resultado = conciliar(lerOfx(abrir(ofx)), lerVendas(abrir(csv)), { dias: Number(values.dias) });
  console.log(values.json ? JSON.stringify(resultado, null, 2) : relatorio(resultado));
} catch (erro) {
  console.error((erro as Error).message);
  process.exitCode = 1;
}

function relatorio(r: Resultado): string {
  const linhas = [`✔ Conciliadas (${r.pares.length})`];
  for (const p of r.pares) {
    linhas.push(`${formatar(p.entrada)}  ← ${p.vendas.map((v) => v.id).join(" + ")}  [${p.regra}]`);
  }
  const secao = (titulo: string, ls: Lancamento[]) => {
    if (ls.length) linhas.push("", `${titulo} (${ls.length})`, ...ls.map((l) => `${formatar(l)}  ${l.id}`));
  };
  secao("? Ambíguas, precisam de alguém olhando", r.ambiguas);
  secao("✖ Entrou no banco sem venda", r.entradasSemVenda);
  secao("✖ Venda que não caiu no banco", r.vendasSemEntrada);
  return linhas.join("\n");
}

function formatar(l: Lancamento): string {
  const [ano, mes, dia] = l.data.split("-");
  const valor = (l.centavos / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 });
  return `  ${dia}/${mes}/${ano}  ${valor.padStart(10)}  ${l.descricao.slice(0, 24).padEnd(24)}`;
}
