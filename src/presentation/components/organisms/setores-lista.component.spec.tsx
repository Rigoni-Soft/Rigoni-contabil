import { render, screen, within } from "@testing-library/react";

import { SetoresLista } from "./setores-lista.component";

const setor = (parcial: Partial<React.ComponentProps<typeof SetoresLista>["setores"][number]>) => ({
  slug: "rh",
  nome: "RH",
  ativo: true,
  recepcao: false,
  lider: "Ana Souza",
  pessoasAtivas: 3,
  ...parcial,
});

const linhaDe = (nome: string) => screen.getByRole("link", { name: new RegExp(`^${nome}`) });

describe("SetoresLista", () => {
  it("mostra nome, Líder, quantidade de pessoas e status, e a linha abre a tela do Setor", () => {
    render(<SetoresLista setores={[setor({})]} />);

    const linha = linhaDe("RH");
    expect(linha).toHaveAttribute("href", "/administrativo/setores/rh");
    expect(linha).toHaveTextContent("Líder: Ana Souza");
    expect(linha).toHaveTextContent("3 pessoas ativas");
    expect(within(linha).getByText("Ativo")).toBeInTheDocument();
    expect(within(linha).queryByText("Recepção")).not.toBeInTheDocument();
  });

  it("marca a Recepção com selo e escreve a pessoa única no singular", () => {
    render(
      <SetoresLista
        setores={[
          setor({ slug: "recepcao", nome: "Atendimento", recepcao: true, pessoasAtivas: 1 }),
        ]}
      />,
    );

    expect(within(linhaDe("Atendimento")).getByText("Recepção")).toBeInTheDocument();
    expect(linhaDe("Atendimento")).toHaveTextContent("1 pessoa ativa");
  });

  it("distingue o Setor inativo pelo selo e pelo nome atenuado", () => {
    render(<SetoresLista setores={[setor({ ativo: false, nome: "Fiscal" })]} />);

    expect(within(linhaDe("Fiscal")).getByText("Inativo")).toBeInTheDocument();
    expect(screen.getByText("Fiscal")).toHaveClass("text-muted-foreground");
  });

  it("diz quando o Setor está sem Líder", () => {
    render(<SetoresLista setores={[setor({ lider: null, pessoasAtivas: 0 })]} />);

    expect(linhaDe("RH")).toHaveTextContent("Sem Líder");
    expect(linhaDe("RH")).toHaveTextContent("0 pessoas ativas");
  });
});
