import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { BuscaDeCliente } from "./busca-de-cliente.component";
import { PainelDoCliente } from "./painel-do-cliente.component";

const BASE = {
  termo: "pad",
  onTermoChange: jest.fn(),
  inativos: false,
  onInativosChange: jest.fn(),
  onKeyDown: jest.fn(),
  buscando: false,
  semResultado: false,
  abrindo: false,
  onTentarNovamente: jest.fn(),
  sugestoes: [
    {
      id: "1",
      empresa: "Padaria",
      cnpj: "11.444.777/0001-61",
      situacao: "ativo" as const,
      iniciaEm: null,
    },
  ],
  indiceAtivo: 0,
  onDestacar: jest.fn(),
  onSelecionar: jest.fn(),
  idLista: "lista",
  idOpcao: (i: number) => `opcao-${i}`,
};

describe("BuscaDeCliente", () => {
  it("abrindo vence a busca e o sem resultado; a falha ao abrir vence a da busca", () => {
    render(
      <BuscaDeCliente
        {...BASE}
        sugestoes={[]}
        buscando
        semResultado
        abrindo
        falhaDaBusca="Não foi possível buscar os clientes."
        falhaAoAbrir="Não foi possível abrir o cliente. Tente novamente."
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("Abrindo…");
    expect(screen.queryByText("Buscando…")).not.toBeInTheDocument();
    expect(screen.getByText(/Não foi possível abrir o cliente/)).toBeInTheDocument();
    expect(screen.queryByText(/Não foi possível buscar/)).not.toBeInTheDocument();
  });

  it("combobox expandido com a lista; escolher entrega o id", async () => {
    const aoSelecionar = jest.fn();
    render(<BuscaDeCliente {...BASE} onSelecionar={aoSelecionar} />);

    expect(screen.getByRole("combobox", { name: "Empresa ou CNPJ" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByRole("status")).toHaveTextContent("1 sugestão encontrada.");
    await userEvent.setup().click(screen.getByRole("option", { name: /Padaria/ }));

    expect(aoSelecionar).toHaveBeenCalledWith("1");
  });

  it("marca o de início futuro e o inativo com selo, e o ativo sem selo", () => {
    const sugestoes = [
      ...BASE.sugestoes,
      {
        id: "2",
        empresa: "Mercearia",
        cnpj: "1",
        situacao: "a_iniciar" as const,
        iniciaEm: "2027-03-05",
      },
      { id: "3", empresa: "Oficina", cnpj: "2", situacao: "encerrado" as const, iniciaEm: null },
    ];
    render(<BuscaDeCliente {...BASE} sugestoes={sugestoes} />);

    expect(screen.getByText("Inicia em 05/03")).toBeInTheDocument();
    expect(screen.getByText("Inativo")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /Padaria/ })).not.toHaveTextContent(/Inicia|Inativo/);
  });

  it("o filtro 'Só inativos' entrega a marcação", async () => {
    const aoMudar = jest.fn();
    render(<BuscaDeCliente {...BASE} onInativosChange={aoMudar} />);

    await userEvent.setup().click(screen.getByRole("checkbox", { name: "Só inativos" }));

    expect(aoMudar).toHaveBeenCalledWith(true);
  });

  it("buscando mostra o aviso e não a lista", () => {
    render(<BuscaDeCliente {...BASE} buscando sugestoes={[]} indiceAtivo={null} />);

    expect(screen.getAllByText("Buscando…").length).toBeGreaterThan(0);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });
});

describe("PainelDoCliente", () => {
  it("mostra o título focável e a ação 'Nova busca'", async () => {
    const aoNovaBusca = jest.fn();
    render(
      <PainelDoCliente
        titulo="Editar cadastro operacional"
        tituloRef={null}
        onNovaBusca={aoNovaBusca}
      >
        <p>formulário</p>
      </PainelDoCliente>,
    );

    expect(screen.getByRole("heading", { name: "Editar cadastro operacional" })).toHaveAttribute(
      "tabindex",
      "-1",
    );
    await userEvent.setup().click(screen.getByRole("button", { name: "Nova busca" }));
    expect(aoNovaBusca).toHaveBeenCalled();
  });
});
