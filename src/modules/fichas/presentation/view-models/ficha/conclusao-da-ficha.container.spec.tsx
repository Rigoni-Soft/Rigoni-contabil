import { render, screen } from "@testing-library/react";

import { ConclusaoDaFichaContainer } from "./conclusao-da-ficha.container";
import { useProvidenciarEConcluir } from "./use-providenciar-e-concluir.hook";

jest.mock("./use-providenciar-e-concluir.hook", () => ({ useProvidenciarEConcluir: jest.fn() }));

const providencia = {
  chave: "receita",
  nome: "Receita Estadual",
  prazo: null,
  valores: {
    estado: "a_fazer",
    data: "",
    valor: "",
    setorDoAcesso: "",
    responsavel: "",
    observacao: "",
  },
  opcoesDeEstado: [{ valor: "a_fazer", rotulo: "A fazer" }],
  aoMudar: jest.fn(),
};

function renderizar(hrefDoCliente?: string) {
  const concluida = Boolean(hrefDoCliente);
  jest.mocked(useProvidenciarEConcluir).mockReturnValue({
    concluida,
    formulario: {
      grupos: [{ titulo: "Travam a conclusão", providencias: [providencia] }],
      salvando: false,
      travado: concluida,
      faltamParaConcluir: ["Receita Estadual"],
      erro: undefined,
      sucesso: undefined,
      aoSalvar: jest.fn(),
      aoCancelar: jest.fn(),
    },
    conclusao: {
      cnpj: "",
      aoMudarCnpj: jest.fn(),
      podeConcluir: false,
      aoSairDoCnpj: jest.fn(),
      concluindo: false,
      aoConcluir: jest.fn(),
      erro: undefined,
      falha: undefined,
      hrefDoCliente,
      refDoResultado: { current: null },
      tipo: "alteracao",
    },
  });
  render(
    <ConclusaoDaFichaContainer
      conclusao={{ fichaId: "f1", tipo: "alteracao" }}
      providencias={{ alvo: { fichaId: "f1" }, itens: [], setores: [], voltarHref: "/" }}
      faltamParaConcluir={["Receita Estadual"]}
    />,
  );
}

describe("ConclusaoDaFichaContainer", () => {
  it("mostra as providências editáveis e o Concluir do tipo da Ficha", () => {
    renderizar();

    expect(screen.getByRole("heading", { name: "Concluir a alteração" })).toBeInTheDocument();
    expect(screen.getByLabelText("Estado")).toBeEnabled();
    expect(screen.getByText("Faltam para concluir: Receita Estadual.")).toBeInTheDocument();
  });

  it("concluída, as providências ficam só para leitura", () => {
    renderizar("/clientes/c1");

    expect(screen.getByLabelText("Estado")).toHaveAttribute("readonly");
    expect(screen.getByLabelText("Estado")).toHaveValue("A fazer");
    expect(screen.queryByRole("button", { name: "Salvar" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Faltam para concluir/)).not.toBeInTheDocument();
  });
});
