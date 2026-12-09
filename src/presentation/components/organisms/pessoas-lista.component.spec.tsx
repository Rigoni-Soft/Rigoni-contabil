import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { PessoasLista, type PessoasListaProps } from "./pessoas-lista.component";

const ANA = {
  id: "u1",
  nome: "Ana",
  email: "ana@x.local",
  papel: "funcionario",
  setor: "rh",
  desativado: false,
  desativacaoPendente: false,
};

function montar(sobrescritas: Partial<PessoasListaProps> = {}) {
  const props: PessoasListaProps = {
    pessoas: [ANA, { ...ANA, id: "u2", nome: "Beto", papel: "lider_setor", desativado: true }],
    rotulosDeSetor: { rh: "RH", contabil: "Contábil" },
    setores: [
      ["contabil", "Contábil"],
      ["rh", "RH"],
    ],
    termo: "",
    setor: "",
    situacao: "",
    aoMudarTermo: jest.fn(),
    aoMudarSetor: jest.fn(),
    aoMudarSituacao: jest.fn(),
    buscando: false,
    ...sobrescritas,
  };
  render(<PessoasLista {...props} />);
  return props;
}

describe("PessoasLista", () => {
  it("cada linha abre a tela da pessoa e mostra Papel, Setor e situação", () => {
    montar();

    const [ana, beto] = screen.getAllByRole("link");
    expect(ana).toHaveAttribute("href", "/administrativo/funcionarios/u1");
    expect(ana).toHaveTextContent("Funcionário · RH");
    expect(ana).not.toHaveTextContent("Desativado");
    expect(beto).toHaveTextContent("Líder de setor · RH");
    expect(beto).toHaveTextContent("Desativado");
    expect(screen.getByRole("status")).toHaveTextContent("2 pessoas");
  });

  it("repassa o termo e os filtros", async () => {
    const props = montar();

    await userEvent.type(screen.getByLabelText("Buscar por nome"), "a");
    await userEvent.selectOptions(screen.getByLabelText("Setor"), "contabil");
    await userEvent.selectOptions(screen.getByLabelText("Situação"), "desativado");

    expect(props.aoMudarTermo).toHaveBeenCalledWith("a");
    expect(props.aoMudarSetor).toHaveBeenCalledWith("contabil");
    expect(props.aoMudarSituacao).toHaveBeenCalledWith("desativado");
  });

  it("sem resultado, diz que não achou ninguém", () => {
    montar({ pessoas: [] });

    expect(screen.getByRole("status")).toHaveTextContent("Nenhuma pessoa encontrada.");
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("na falha, mostra o erro em vez da lista", () => {
    montar({ erro: "Não foi possível carregar as pessoas." });

    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar");
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });
});
