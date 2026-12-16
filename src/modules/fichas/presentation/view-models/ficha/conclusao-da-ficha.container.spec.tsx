import { render, screen } from "@testing-library/react";

import { useProvidenciar } from "@/modules/fichas/presentation/view-models/providencias/use-providenciar.hook";

import { ConclusaoDaFichaContainer } from "./conclusao-da-ficha.container";
import { useConclusaoDaFicha } from "./use-conclusao-da-ficha.hook";

jest.mock("./use-conclusao-da-ficha.hook", () => ({ useConclusaoDaFicha: jest.fn() }));
jest.mock("@/modules/fichas/presentation/view-models/providencias/use-providenciar.hook", () => ({
  useProvidenciar: jest.fn(),
}));

const gravar = jest.fn();
const recarregar = jest.fn();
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
const providencias = {
  alvo: { fichaId: "f1" },
  itens: [
    {
      chave: "receita",
      nome: "Receita Estadual",
      estado: "a_fazer",
      data: null,
      observacao: null,
      valor: null,
      tipoDeValor: null,
      documento: null,
      acessoAPortal: false,
      setorDoAcesso: null,
      responsavel: null,
      marcadoEm: null,
    },
  ],
  setores: [],
  voltarHref: "/admin/formularios",
  permanece: true,
};

function renderizar(hrefDoCliente?: string) {
  jest.mocked(useProvidenciar).mockReturnValue({
    gravar,
    recarregar,
    formulario: {
      grupos: [{ titulo: "Travam a conclusão", providencias: [providencia] }],
      salvando: false,
      erro: undefined,
      sucesso: undefined,
      aoSalvar: jest.fn(),
      aoCancelar: jest.fn(),
    },
  });
  jest.mocked(useConclusaoDaFicha).mockReturnValue({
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
  });
  render(
    <ConclusaoDaFichaContainer
      conclusao={{ fichaId: "f1", tipo: "alteracao" }}
      providencias={providencias}
      faltamParaConcluir={["Receita Estadual"]}
    />,
  );
}

describe("ConclusaoDaFichaContainer", () => {
  it("o Concluir grava antes as providências editadas", () => {
    renderizar();

    expect(useConclusaoDaFicha).toHaveBeenCalledWith({
      fichaId: "f1",
      tipo: "alteracao",
      antesDeConcluir: gravar,
      aoFalhar: recarregar,
    });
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
