import type { Lancamento } from "./tipos.ts";
import { lerCentavos, lerData } from "./valores.ts";

/** OFX 1.x é SGML: a tag de um campo pode não fechar. Este leitor aceita os dois jeitos. */
export function lerOfx(texto: string): Lancamento[] {
  if (!/<OFX>/i.test(texto)) throw new Error("O arquivo não parece ser OFX");
  const blocos = texto.split(/<STMTTRN>/i).slice(1);
  return blocos.map((resto, i) => {
    const bloco = resto.split(/<\/STMTTRN>|<\/BANKTRANLIST>/i)[0]!;
    const campo = (tag: string) => new RegExp(`<${tag}>([^<\\r\\n]*)`, "i").exec(bloco)?.[1]?.trim() ?? "";
    // No OFX não há separador de milhar, então "100.000" são cem reais.
    const valor = campo("TRNAMT").replace(",", ".").replace(/(\.\d\d)0+$/, "$1");
    return {
      id: campo("FITID") || `ofx-${i + 1}`,
      data: lerData(campo("DTPOSTED")),
      centavos: lerCentavos(valor),
      descricao: desescapar(campo("MEMO") || campo("NAME")),
    };
  });
}

function desescapar(t: string): string {
  return t.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}
