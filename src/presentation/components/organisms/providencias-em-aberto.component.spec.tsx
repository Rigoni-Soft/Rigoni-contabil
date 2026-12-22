import { render, screen, within } from "@testing-library/react";

import { ProvidenciasEmAberto } from "./providencias-em-aberto.component";

const EMPRESAS = [
  {
    id: "ficha:f1",
    empresa: "Padaria Ltda",
    cnpj: null,
    tipo: "Abertura",
    href: "/admin/formularios/f1/providencias",
    vencidas: 2,
    providencias: [
      {
        chave: "a",
        nome: "Código do Simples",
        obrigatoria: true,
        prazo: "2027-01-09",
        vencida: true,
      },
      { chave: "b", nome: "Alvará", obrigatoria: false, prazo: null, vencida: false },
    ],
  },
];

const montar = (props: Partial<React.ComponentProps<typeof ProvidenciasEmAberto>> = {}) =>
  render(
    <ProvidenciasEmAberto
      titulo="Providências em aberto"
      empresas={EMPRESAS}
      prazoPorExtenso={(prazo) => (prazo ? "09/01/2027" : "sem prazo")}
      rotuloDaPagina="Página 1 de 1"
      {...props}
    />,
  );

describe("ProvidenciasEmAberto", () => {
  it("lista a empresa com o tipo, as vencidas e cada providência com o prazo", () => {
    montar();

    const linha = screen.getAllByRole("listitem")[0];
    expect(within(linha).getByText("Padaria Ltda")).toBeInTheDocument();
    expect(within(linha).getByText("Abertura")).toBeInTheDocument();
    expect(within(linha).getByText("2 vencidas")).toBeInTheDocument();
    expect(within(linha).getByText("Venceu em 09/01/2027")).toBeInTheDocument();
    expect(within(linha).getByText("Alvará (pode ficar para depois)")).toBeInTheDocument();
    expect(within(linha).getByText("sem prazo")).toBeInTheDocument();
  });

  it("leva ao Providenciar da empresa", () => {
    montar();

    expect(screen.getByRole("link", { name: "Providenciar: Padaria Ltda" })).toHaveAttribute(
      "href",
      "/admin/formularios/f1/providencias",
    );
  });

  it("sem empresas, diz que não há providência em aberto", () => {
    montar({ empresas: [] });

    expect(screen.getByText("Nenhuma providência em aberto.")).toBeInTheDocument();
  });

  it("com filtro oferece voltar a todas; sem filtro não oferece", () => {
    const { unmount } = montar({ limparFiltroHref: "/societario" });
    expect(screen.getByRole("link", { name: "Ver todas as providências" })).toHaveAttribute(
      "href",
      "/societario",
    );
    unmount();

    montar();
    expect(screen.queryByRole("link", { name: "Ver todas as providências" })).toBeNull();
  });

  it("pagina com Anterior e Próxima só quando há para onde ir", () => {
    const { unmount } = montar({
      rotuloDaPagina: "Página 2 de 3",
      anteriorHref: "/societario",
      proximaHref: "/societario?pagina=3",
    });
    expect(screen.getByText("Página 2 de 3")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Anterior" })).toHaveAttribute("href", "/societario");
    expect(screen.getByRole("link", { name: "Próxima" })).toHaveAttribute(
      "href",
      "/societario?pagina=3",
    );
    unmount();

    montar();
    expect(screen.queryByRole("navigation", { name: "Páginas" })).toBeNull();
  });
});
