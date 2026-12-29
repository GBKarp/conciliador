import type { Lancamento } from "./tipos.ts";
import { lerCentavos, lerData } from "./valores.ts";

/** OFX 1.x é SGML: a tag de um campo pode não fechar. Este leitor aceita os dois jeitos. */
export function lerOfx(texto: string): Lancamento[] {
  if (!/<OFX>/i.test(texto)) throw new Error("O arquivo não parece ser OFX");
  const blocos = texto.split(/<STMTTRN>/i).slice(1);
  return blocos.map((resto, i) => {
    const bloco = resto.split(/<\/STMTTRN>|<\/BANKTRANLIST>/i)[0]!;
    const campo = (tag: string) => new RegExp(`<${tag}>([^<\\r\\n]*)`, "i").exec(bloco)?.[1]?.trim() ?? "";
    return {
      id: campo("FITID") || `ofx-${i + 1}`,
      data: lerData(campo("DTPOSTED")),
      centavos: lerValorOfx(campo("TRNAMT")),
      descricao: desescapar(campo("MEMO") || campo("NAME")),
    };
  });
}

/** No OFX não há separador de milhar, então "100.000" são cem reais. */
function lerValorOfx(texto: string): number {
  if (!/^[+-]?\d+([.,]\d+)?$/.test(texto)) throw new Error(`Valor inválido no OFX: "${texto}"`);
  const [inteiro, decimais = ""] = texto.split(/[.,]/);
  return lerCentavos(`${inteiro},${decimais.replace(/0+$/, "") || "0"}`);
}

function desescapar(t: string): string {
  return t.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}
