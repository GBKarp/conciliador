import { conciliar, decodificar, lerOfx, lerVendas, type Lancamento } from "@conciliador/core";
import { useMemo, useState } from "react";
import extratoExemplo from "../../../exemplos/extrato.ofx?raw";
import vendasExemplo from "../../../exemplos/vendas.csv?raw";
import { Livro } from "./Livro.tsx";

type Arquivo = { nome: string; lancamentos: Lancamento[]; erro?: undefined } | { nome: string; erro: string };

export function App() {
  const [extrato, setExtrato] = useState<Arquivo>();
  const [vendas, setVendas] = useState<Arquivo>();
  const [dias, setDias] = useState(3);

  const resultado = useMemo(() => {
    if (!extrato || !vendas || extrato.erro !== undefined || vendas.erro !== undefined) return null;
    return conciliar(extrato.lancamentos, vendas.lancamentos, { dias });
  }, [extrato, vendas, dias]);

  const usarExemplo = () => {
    setExtrato(interpretar("extrato.ofx", extratoExemplo, lerOfx));
    setVendas(interpretar("vendas.csv", vendasExemplo, lerVendas));
  };

  return (
    <main>
      <header>
        <h1>O que vendeu caiu no banco?</h1>
        <p>
          Escolha o extrato e a planilha de vendas. Tudo é lido aqui no navegador, nenhum arquivo é
          enviado.
        </p>
      </header>

      <section className="entrada" aria-label="Arquivos">
        <Seletor rotulo="Extrato do banco (OFX)" aceita=".ofx" arquivo={extrato} ler={lerOfx} aoLer={setExtrato} />
        <Seletor rotulo="Planilha de vendas (CSV)" aceita=".csv,.txt" arquivo={vendas} ler={lerVendas} aoLer={setVendas} />
        <label className="campo">
          Dias até o dinheiro cair
          <input
            type="number"
            min={0}
            max={60}
            value={dias}
            onChange={(e) => setDias(Math.min(60, Math.max(0, Math.trunc(e.target.valueAsNumber) || 0)))}
          />
        </label>
      </section>

      {resultado ? (
        <Livro resultado={resultado} />
      ) : (
        <p className="vazio">
          Sem arquivos à mão? <button onClick={usarExemplo}>Ver com dados de exemplo</button>
        </p>
      )}
    </main>
  );
}

type SeletorProps = {
  rotulo: string;
  aceita: string;
  arquivo: Arquivo | undefined;
  ler: (texto: string) => Lancamento[];
  aoLer: (arquivo: Arquivo) => void;
};

function Seletor({ rotulo, aceita, arquivo, ler, aoLer }: SeletorProps) {
  const escolher = async (file: File | undefined) => {
    if (!file) return;
    aoLer(interpretar(file.name, decodificar(new Uint8Array(await file.arrayBuffer())), ler));
  };
  return (
    <label className="campo">
      {rotulo}
      <input
        type="file"
        accept={aceita}
        onChange={(e) => {
          void escolher(e.target.files?.[0]);
          e.target.value = ""; // deixa escolher o mesmo arquivo de novo depois de corrigir
        }}
      />
      <span className={arquivo?.erro === undefined ? "situacao" : "situacao erro"} role="status">
        {!arquivo
          ? "Nenhum arquivo escolhido"
          : arquivo.erro === undefined
            ? `${arquivo.nome}, ${arquivo.lancamentos.length} linhas`
            : `${arquivo.nome}: ${arquivo.erro}`}
      </span>
    </label>
  );
}

function interpretar(nome: string, texto: string, ler: (texto: string) => Lancamento[]): Arquivo {
  try {
    return { nome, lancamentos: ler(texto) };
  } catch (erro) {
    return { nome, erro: (erro as Error).message };
  }
}
