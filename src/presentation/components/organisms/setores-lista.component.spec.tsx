import { render, screen, within } from "@testing-library/react";

import { SetoresLista } from "./setores-lista.component";

const setor = (parcial: Partial<React.ComponentProps<typeof SetoresLista>["setores"][number]>) => ({
  slug: "rh",
  nome: "RH",
  ativo: true,
  recepcao: false,
  apoio: "Líder: Ana Souza · 3 pessoas ativas",
  ...parcial,
});

const linhaDe = (nome: string) => screen.getByRole("link", { name: new RegExp(`^${nome}`) });

describe("SetoresLista", () => {
  it("mostra nome, apoio e status, e a linha abre a tela do Setor", () => {
    render(<SetoresLista setores={[setor({})]} />);

    const linha = linhaDe("RH");
    expect(linha).toHaveAttribute("href", "/administrativo/setores/rh");
    expect(linha).toHaveTextContent("Líder: Ana Souza · 3 pessoas ativas");
    expect(within(linha).getByText("Ativo")).toBeInTheDocument();
    expect(within(linha).queryByText("Recepção")).not.toBeInTheDocument();
  });

  it("marca a Recepção com selo", () => {
    render(
      <SetoresLista setores={[setor({ slug: "recepcao", nome: "Atendimento", recepcao: true })]} />,
    );

    expect(within(linhaDe("Atendimento")).getByText("Recepção")).toBeInTheDocument();
  });

  it("distingue o Setor inativo pelo selo", () => {
    render(<SetoresLista setores={[setor({ ativo: false, nome: "Fiscal" })]} />);

    expect(within(linhaDe("Fiscal")).getByText("Inativo")).toBeInTheDocument();
    expect(within(linhaDe("Fiscal")).queryByText("Ativo")).not.toBeInTheDocument();
  });
});
