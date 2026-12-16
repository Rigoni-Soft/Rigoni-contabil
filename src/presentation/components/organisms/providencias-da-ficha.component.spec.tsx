import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import {
  ProvidenciasDaFicha,
  type GrupoDeProvidencias,
  type ProvidenciaEmEdicao,
} from "./providencias-da-ficha.component";

const grupos: GrupoDeProvidencias[] = [
  {
    titulo: "Travam a conclusão",
    providencias: [
      {
        chave: "codigo_do_simples",
        nome: "Código do Simples Nacional",
        estadoRotulo: "A fazer",
        detalhes: [],
        observacao: null,
        prazo: { texto: "Venceu em 10/12/2026", vencida: true },
      },
    ],
  },
  {
    titulo: "Podem ficar para depois",
    providencias: [
      {
        chave: "bombeiros",
        nome: "Bombeiros",
        estadoRotulo: "Feito",
        detalhes: ["Data 15/12/2026"],
        observacao: null,
        prazo: null,
      },
    ],
  },
];

const edicao: ProvidenciaEmEdicao = {
  chave: "bombeiros",
  valores: {
    estado: "feito",
    data: "",
    valor: "",
    setorDoAcesso: "",
    observacao: "",
    responsavel: "",
  },
  aoMudar: jest.fn(),
  opcoesDeEstado: [{ valor: "feito", rotulo: "Feito" }],
  salvando: false,
  aoSalvar: jest.fn(),
  aoCancelar: jest.fn(),
};

describe("ProvidenciasDaFicha", () => {
  it("separa as que travam a conclusão das que podem ficar para depois", () => {
    render(<ProvidenciasDaFicha grupos={grupos} />);

    const travam = screen.getByRole("heading", { name: "Travam a conclusão" });
    const depois = screen.getByRole("heading", { name: "Podem ficar para depois" });
    expect(travam).toBeInTheDocument();
    expect(depois).toBeInTheDocument();
    expect(screen.getByText("Venceu em 10/12/2026")).toHaveClass("text-destructive");
  });

  it("lista o que falta para concluir", () => {
    render(
      <ProvidenciasDaFicha grupos={grupos} faltamParaConcluir={["Código do Simples Nacional"]} />,
    );

    expect(
      screen.getByText("Faltam para concluir: Código do Simples Nacional."),
    ).toBeInTheDocument();
  });

  it("só lê quando não há ação de editar", () => {
    render(<ProvidenciasDaFicha grupos={grupos} />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("edita pela chave da providência", async () => {
    const aoEditar = jest.fn();
    render(<ProvidenciasDaFicha grupos={grupos} aoEditar={aoEditar} />);

    await userEvent.click(screen.getByRole("button", { name: "Editar Bombeiros" }));

    expect(aoEditar).toHaveBeenCalledWith("bombeiros");
  });

  it("o formulário substitui só a linha em edição", () => {
    render(<ProvidenciasDaFicha grupos={grupos} aoEditar={jest.fn()} emEdicao={edicao} />);

    const formulario = screen.getByRole("form", { name: "Editar Bombeiros" });
    expect(within(formulario).getByLabelText("Estado")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Editar Bombeiros" })).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Editar Código do Simples Nacional" }),
    ).toBeInTheDocument();
  });

  it("devolve o foco ao botão de editar da linha que fechou", () => {
    render(<ProvidenciasDaFicha grupos={grupos} aoEditar={jest.fn()} chaveParaFocar="bombeiros" />);

    expect(screen.getByRole("button", { name: "Editar Bombeiros" })).toHaveFocus();
  });

  it("avisa quando não há providência", () => {
    render(<ProvidenciasDaFicha grupos={[]} />);

    expect(screen.getByText("Nenhuma providência por aqui.")).toBeInTheDocument();
  });
});
