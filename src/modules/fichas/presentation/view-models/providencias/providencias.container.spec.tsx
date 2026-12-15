import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ProvidenciasContainer } from "./providencias.container";
import { useProvidencias } from "./use-providencias.hook";

jest.mock("./use-providencias.hook", () => ({ useProvidencias: jest.fn() }));

const grupos = [
  {
    titulo: "Travam a conclusão",
    providencias: [
      {
        chave: "codigo_do_simples",
        nome: "Código do Simples Nacional",
        estadoRotulo: "A fazer",
        detalhes: [],
        observacao: null,
        prazo: null,
      },
    ],
  },
];

describe("ProvidenciasContainer", () => {
  it("entrega ao organismo o que o hook calcula, com o que falta para concluir", async () => {
    const aoEditar = jest.fn();
    jest.mocked(useProvidencias).mockReturnValue({
      grupos,
      emEdicao: undefined,
      chaveParaFocar: undefined,
      aoEditar,
    });
    render(
      <ProvidenciasContainer
        alvo={{ fichaId: "f1" }}
        itens={[]}
        setores={[]}
        podeMarcar
        faltamParaConcluir={["Código do Simples Nacional"]}
      />,
    );

    expect(
      screen.getByText("Faltam para concluir: Código do Simples Nacional."),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Editar Código do Simples Nacional" }),
    );

    expect(aoEditar).toHaveBeenCalledWith("codigo_do_simples");
  });

  it("repassa o alvo e as permissões ao hook", () => {
    jest.mocked(useProvidencias).mockReturnValue({
      grupos: [],
      emEdicao: undefined,
      chaveParaFocar: undefined,
      aoEditar: undefined,
    });
    render(
      <ProvidenciasContainer
        alvo={{ clienteId: "c1" }}
        itens={[]}
        setores={[{ valor: "rh", rotulo: "RH" }]}
        podeMarcar={false}
      />,
    );

    expect(useProvidencias).toHaveBeenCalledWith({
      alvo: { clienteId: "c1" },
      itens: [],
      setores: [{ valor: "rh", rotulo: "RH" }],
      podeMarcar: false,
    });
  });
});
