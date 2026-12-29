import assert from "node:assert/strict";
import { test } from "node:test";
import { lerVendas } from "../src/csv.ts";
import { lerOfx } from "../src/ofx.ts";
import { decodificar, lerCentavos, lerData } from "../src/valores.ts";

test("lê valores nos formatos brasileiro e americano", () => {
  const casos: [string, number][] = [
    ["1.234,56", 123456], ["1,234.56", 123456], ["1234.5", 123450], ["R$ 10", 1000],
    ["-3,5", -350], ["1.234", 123400], ["0,29", 29], ["-0,10", -10],
  ];
  for (const [texto, esperado] of casos) assert.equal(lerCentavos(texto), esperado, texto);
  for (const ruim of ["", "abc", "1,239"]) assert.throws(() => lerCentavos(ruim), /Valor/, ruim);
});

test("lê datas e recusa as que não existem", () => {
  assert.equal(lerData("28/02/2026"), "2026-02-28");
  assert.equal(lerData("20260228120000[-3:BRT]"), "2026-02-28");
  assert.throws(() => lerData("31/02/2026"));
});

test("lê OFX com e sem tag de fechamento", () => {
  const sgml = "<OFX><STMTTRN>\n<DTPOSTED>20260302\n<TRNAMT>-10,50\n<FITID>1\n<MEMO>A &amp; B\n</STMTTRN></OFX>";
  const xml = "<OFX><STMTTRN><DTPOSTED>20260302</DTPOSTED><TRNAMT>-10.500</TRNAMT><FITID>1</FITID><MEMO>A &amp; B</MEMO></STMTTRN></OFX>";
  const esperado = [{ id: "1", data: "2026-03-02", centavos: -1050, descricao: "A & B" }];
  assert.deepEqual(lerOfx(sgml), esperado);
  assert.deepEqual(lerOfx(xml), esperado);
  assert.throws(() => lerOfx("oi"), /OFX/);
});

test("lê CSV com aspas, acento no cabeçalho e linha em branco", () => {
  const csv = '\uFEFFData,Valor,Descrição\r\n2026-03-02,"1.234,56","Silva, ""Zé"""\r\n\r\n2026-03-03,5.00,x\r\n';
  assert.deepEqual(lerVendas(csv), [
    { id: "linha-2", data: "2026-03-02", centavos: 123456, descricao: 'Silva, "Zé"' },
    { id: "linha-4", data: "2026-03-03", centavos: 500, descricao: "x" },
  ]);
});

test("erro do CSV diz a linha", () => {
  assert.throws(() => lerVendas("data;valor\n02/03/2026;10\n02/03/2026;dez"), /Linha 3/);
  assert.throws(() => lerVendas("a;b\n1;2"), /colunas data e valor/);
});

test("lê arquivo em Windows-1252", () => {
  assert.equal(decodificar(Uint8Array.from([0x4a, 0x6f, 0xe3, 0x6f])), "João");
});

test("recusa fração de centavo no OFX em vez de ler como milhar", () => {
  const ofx = (v: string) => `<OFX><STMTTRN><DTPOSTED>20260302<TRNAMT>${v}<FITID>1</STMTTRN></OFX>`;
  assert.throws(() => lerOfx(ofx("100.505")), /fração de centavo/);
  assert.equal(lerOfx(ofx("100.000"))[0]?.centavos, 10_000);
  assert.equal(lerOfx(ofx("7"))[0]?.centavos, 700);
});

test("recusa coluna sobrando, que costuma ser vírgula decimal sem aspas", () => {
  assert.throws(() => lerVendas("id,data,valor\nV1,02/03/2026,150,50"), /mais colunas/);
});

test("aspas no meio do texto são só texto", () => {
  const vendas = lerVendas('data;valor;cliente\n02/03/2026;10;Cabo 5"\n02/03/2026;20;Ana\n02/03/2026;30;Tubo 3"');
  assert.deepEqual(vendas.map((v) => v.descricao), ['Cabo 5"', "Ana", 'Tubo 3"']);
});
