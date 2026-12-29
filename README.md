# conciliador

Cruza o extrato do banco (OFX) com a planilha de vendas (CSV) e mostra o que bateu, o que entrou sem venda e o que foi vendido e não caiu. TypeScript, sem dependências.

Pra pequeno negócio que hoje faz isso no olho, linha por linha.

**[Testar no navegador](https://gbkarp.github.io/conciliador/)**

![Extrato de um lado, vendas do outro e o que não bateu em vermelho](docs/tela.png)

## Rodando

Precisa de Node 22.18 ou mais novo.

```sh
npm install
npm run dev
```

A tela lê os arquivos no próprio navegador, nada é enviado. Também dá pra usar no terminal. Os arquivos de `exemplos/` são fictícios:

```console
$ node packages/core/src/cli.ts exemplos/extrato.ofx exemplos/vendas.csv
✔ Conciliadas (5)
  02/03/2026      150,00  PIX RECEBIDO ANA          ← V01  [valor exato]
  03/03/2026       89,90  PIX RECEBIDO              ← V02  [valor exato]
  05/03/2026    1.250,00  TED RECEBIDA              ← V06  [valor exato]
  04/03/2026      130,00  CREDITO CARTAO            ← V03 + V04 + V05  [total do dia]
  06/03/2026      100,00  CREDITO CARTAO            ← V07 + V08  [soma de vendas]

✖ Entrou no banco sem venda (1)
  06/03/2026       64,00  DEPOSITO EM DINHEIRO      7

✖ Venda que não caiu no banco (1)
  05/03/2026      210,00  Iara                      V09
```

| Opção | O que faz |
| --- | --- |
| `--dias 3` | Quantos dias depois da venda o dinheiro ainda pode cair |
| `--json` | Devolve o resultado em JSON |

O CSV precisa de cabeçalho com `data` e `valor`. `pedido` e `cliente` são opcionais. Aceita `;` ou `,`, datas `02/03/2026` ou `2026-03-02` e valores `1.234,56` ou `1234.56`.

## Como ele decide

As regras rodam da mais segura pra menos segura:

1. **Valor exato:** uma entrada, uma venda, dentro do prazo.
2. **Total do dia:** a entrada é a soma de todas as vendas em aberto de um dia. É o caso do depósito em lote.
3. **Soma de vendas:** a entrada é a soma de algumas vendas, e só existe **uma** combinação que fecha.

Se mais de uma combinação fecha, ele não chuta: a entrada vai pra lista de ambíguas pra alguém olhar. Com vendas demais em aberto pra testar todas as combinações, a entrada vai pra mesma lista.

## Limites

- Valor exato não prova que é a mesma venda. Duas vendas de R$ 50 no mesmo dia são iguais pra ele.
- Não desconta taxa de maquininha. Se o banco recebe o valor líquido, a planilha precisa estar em líquido também.
- Só olha dinheiro entrando. Pagamentos e tarifas do extrato são ignorados.

## Estrutura

| Pasta | O que tem |
| --- | --- |
| `packages/core` | Leitura dos arquivos, regras, linha de comando e testes. Sem dependências |
| `apps/web` | Tela em React com Vite |

## Testes

```sh
npm run check
npm test
```
