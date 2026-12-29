/** Aceita "1.234,56", "1234.56", "R$ 10", "-3,5". Devolve centavos. */
export function lerCentavos(texto: string): number {
  let t = texto.replace(/R\$|\s/g, "");
  const virgula = t.lastIndexOf(",");
  const ponto = t.lastIndexOf(".");
  if (virgula > ponto) t = t.replace(/\./g, "").replace(",", ".");
  else if (virgula >= 0) t = t.replace(/,/g, "");
  else if (/^[+-]?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, ""); // 1.234 é mil duzentos e trinta e quatro

  const partes = /^([+-]?)(\d+)(?:\.(\d*))?$/.exec(t);
  if (!partes) throw new Error(`Valor inválido: "${texto}"`);
  const decimais = partes[3] ?? "";
  if (/[1-9]/.test(decimais.slice(2))) throw new Error(`Valor com fração de centavo: "${texto}"`);
  const centavos = Number(partes[2]) * 100 + Number(decimais.slice(0, 2).padEnd(2, "0"));
  return partes[1] === "-" ? -centavos : centavos;
}

/** Aceita AAAA-MM-DD, DD/MM/AAAA e AAAAMMDD (com ou sem hora depois). */
export function lerData(texto: string): string {
  const t = texto.trim();
  const br = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(t);
  const iso = /^(\d{4})-?(\d{2})-?(\d{2})/.exec(t);
  const data = br ? `${br[3]}-${br[2]}-${br[1]}` : iso ? `${iso[1]}-${iso[2]}-${iso[3]}` : "";
  const d = new Date(`${data}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== data) {
    throw new Error(`Data inválida: "${texto}"`);
  }
  return data;
}

/** Bancos brasileiros ainda exportam em Windows-1252. */
export function decodificar(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}
