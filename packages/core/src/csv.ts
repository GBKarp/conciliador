import type { Lancamento } from "./tipos.ts";
import { lerCentavos, lerData } from "./valores.ts";

const COLUNAS = {
  id: ["id", "pedido", "codigo", "numero"],
  data: ["data", "date", "data da venda"],
  valor: ["valor", "total", "amount", "valor total"],
  descricao: ["descricao", "cliente", "historico", "description"],
};

/** Lê vendas de um CSV com cabeçalho. Separador `;` ou `,`, detectado pela primeira linha. */
export function lerVendas(texto: string): Lancamento[] {
  const conteudo = texto.replace(/^\uFEFF/, "");
  const primeira = conteudo.split(/\r?\n/, 1)[0]!;
  const linhas = lerCsv(conteudo, primeira.includes(";") ? ";" : ",");
  const cabecalho = (linhas.shift()?.campos ?? []).map(normalizar);
  const indice = (nome: keyof typeof COLUNAS) => cabecalho.findIndex((c) => COLUNAS[nome].includes(c));

  const [id, data, valor, descricao] = [indice("id"), indice("data"), indice("valor"), indice("descricao")];
  if (data < 0 || valor < 0) throw new Error("O CSV precisa das colunas data e valor");

  return linhas.map(({ campos, numero }) => {
    try {
      if (campos.length > cabecalho.length) throw new Error("tem mais colunas que o cabeçalho");
      return {
        id: campos[id] || `linha-${numero}`,
        data: lerData(campos[data] ?? ""),
        centavos: lerCentavos(campos[valor] ?? ""),
        descricao: campos[descricao] ?? "",
      };
    } catch (erro) {
      throw new Error(`Linha ${numero} do CSV: ${(erro as Error).message}`);
    }
  });
}

function normalizar(t: string): string {
  return t.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();
}

function lerCsv(texto: string, separador: string): { campos: string[]; numero: number }[] {
  const linhas: { campos: string[]; numero: number }[] = [];
  let campos: string[] = [];
  let campo = "";
  let entreAspas = false;
  let numero = 1;
  let inicio = 1;

  const fecharLinha = () => {
    campos.push(campo.trim());
    if (campos.some(Boolean)) linhas.push({ campos, numero: inicio });
    campos = [];
    campo = "";
  };

  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]!;
    if (c === "\n") numero++;
    if (entreAspas) {
      if (c !== '"') campo += c;
      else if (texto[i + 1] === '"') campo += texto[i++];
      else entreAspas = false;
    } else if (c === '"' && campo.trim() === "") entreAspas = true;
    else if (c === separador) {
      campos.push(campo.trim());
      campo = "";
    } else if (c === "\n") {
      fecharLinha();
      inicio = numero;
    } else if (c !== "\r") campo += c;
  }
  if (entreAspas) throw new Error(`Aspas sem fechar a partir da linha ${inicio} do CSV`);
  fecharLinha();
  return linhas;
}
