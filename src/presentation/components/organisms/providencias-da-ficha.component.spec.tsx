import { render, screen } from "@testing-library/react";

import { ProvidenciasDaFicha, type GrupoDeProvidencias } from "./providencias-da-ficha.component";

const href = "/admin/formularios/f1/providencias";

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

describe("ProvidenciasDaFicha", () => {
  it("separa as que travam a conclusão das que podem ficar para depois", () => {
    render(<ProvidenciasDaFicha hrefDeProvidenciar={href} grupos={grupos} />);

    const travam = screen.getByRole("heading", { name: "Travam a conclusão" });
    const depois = screen.getByRole("heading", { name: "Podem ficar para depois" });
    expect(travam).toBeInTheDocument();
    expect(depois).toBeInTheDocument();
    expect(screen.getByText("Venceu em 10/12/2026")).toHaveClass("text-destructive");
  });

  it("lista o que falta para concluir", () => {
    render(
      <ProvidenciasDaFicha
        hrefDeProvidenciar={href}
        grupos={grupos}
        faltamParaConcluir={["Código do Simples Nacional"]}
      />,
    );

    expect(
      screen.getByText("Faltam para concluir: Código do Simples Nacional."),
    ).toBeInTheDocument();
  });

  it("leva à tela Providenciar e não edita na própria lista", () => {
    render(<ProvidenciasDaFicha hrefDeProvidenciar={href} grupos={grupos} />);

    expect(screen.getByRole("link", { name: "Providenciar" })).toHaveAttribute("href", href);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
