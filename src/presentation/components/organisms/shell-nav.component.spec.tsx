import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ROTA_POR_SETOR } from "@/shared/kernel/setores";

import { ShellNav } from "./shell-nav.component";

const SN = { slug: "simples_nacional", nome: "Simples Nacional" };
const RH = { slug: "rh", nome: "RH" };
const FINANCEIRO = { slug: "financeiro", nome: "Financeiro" };
const SEM_ROTA = { slug: "juridico", nome: "Jurídico" };

describe("ShellNav", () => {
  it("Admin vê todos os setores recebidos", () => {
    render(<ShellNav setores={[SN, RH]} />);

    expect(screen.getByText("Simples Nacional")).toBeInTheDocument();
    expect(screen.getByText("RH")).toBeInTheDocument();
  });

  it("Funcionário/Líder vê só o próprio setor (a lista já vem filtrada do caso de uso)", () => {
    render(<ShellNav setores={[SN]} />);

    expect(screen.getByText("Simples Nacional")).toBeInTheDocument();
    expect(screen.queryByText("RH")).not.toBeInTheDocument();
  });

  it("Simples Nacional é um link de verdade pro dashboard exclusivo (#36)", () => {
    render(<ShellNav setores={[SN]} />);

    expect(screen.getByRole("link", { name: "Simples Nacional" })).toHaveAttribute(
      "href",
      "/simples-nacional",
    );
  });

  it("RH é um link de verdade pro dashboard do setor", () => {
    render(<ShellNav setores={[RH]} />);

    expect(screen.getByRole("link", { name: "RH" })).toHaveAttribute("href", "/rh");
  });

  it("Setor sem rota não aparece: nem link nem chip desabilitado", () => {
    render(<ShellNav setores={[SEM_ROTA]} />);

    expect(screen.queryByText("Jurídico")).not.toBeInTheDocument();
    expect(screen.queryByTitle("Tela ainda não construída")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Atendimento" })).toBeInTheDocument();
  });

  it("Setor com slug de propriedade de objeto ('constructor') não vira chip", () => {
    render(<ShellNav setores={[{ slug: "constructor", nome: "Construtor" }]} />);

    expect(screen.queryByText("Construtor")).not.toBeInTheDocument();
  });

  it("mostra o nome vindo do servidor, não um rótulo fixo no código", () => {
    render(<ShellNav setores={[{ slug: "rh", nome: "Recursos Humanos" }]} />);

    expect(screen.getByRole("link", { name: "Recursos Humanos" })).toHaveAttribute("href", "/rh");
  });

  it("só a aba da tela aberta fica selecionada; em '/' nenhuma", () => {
    const { rerender } = render(<ShellNav setores={[SN]} />);
    expect(screen.getByRole("link", { name: "Simples Nacional" })).not.toHaveAttribute(
      "aria-current",
    );

    rerender(<ShellNav setores={[SN]} rotaAtual="/simples-nacional" />);
    expect(screen.getByRole("link", { name: "Simples Nacional" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("tem a aba 'Atendimento' para a tela de Atendimento, ao lado das de Setor", () => {
    render(<ShellNav setores={[SEM_ROTA]} />);

    expect(screen.getByRole("link", { name: "Atendimento" })).toHaveAttribute(
      "href",
      "/atendimento",
    );
  });

  it("marca a aba 'Atendimento' como a página atual quando é a tela aberta", () => {
    render(<ShellNav setores={[SEM_ROTA]} rotaAtual="/atendimento" />);

    expect(screen.getByRole("link", { name: "Atendimento" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});

describe("ShellNav — pendentes de Atendimento (#163)", () => {
  it("mostra o contador no link e o diz por extenso no nome acessível", () => {
    render(<ShellNav setores={[]} pendentesDeAtendimento={3} />);

    const link = screen.getByRole("link", { name: "Atendimento, 3 pendentes" });
    expect(link).toHaveAttribute("href", "/atendimento");
    expect(link).toHaveTextContent("3");
  });

  it("sem pendentes o link fica sem contador e com o nome de sempre", () => {
    render(<ShellNav setores={[]} pendentesDeAtendimento={0} />);

    expect(screen.getByRole("link", { name: "Atendimento" })).toBeInTheDocument();
  });

  it("um pendente fala no singular", () => {
    render(<ShellNav setores={[]} pendentesDeAtendimento={1} />);

    expect(screen.getByRole("link", { name: "Atendimento, 1 pendente" })).toBeInTheDocument();
  });

  it("acima de 99 a pílula mostra 99+ e o nome acessível traz o número inteiro", () => {
    render(<ShellNav setores={[]} pendentesDeAtendimento={120} />);

    const link = screen.getByRole("link", { name: "Atendimento, 120 pendentes" });
    expect(link).toHaveTextContent("99+");
    expect(link).not.toHaveTextContent("120");
  });

  it("diz o aviso numa região de status para leitor de tela, que existe mesmo vazia", () => {
    const { rerender } = render(<ShellNav setores={[]} anuncio="" />);
    const regiao = screen.getByRole("status");
    expect(regiao).toBeEmptyDOMElement();

    rerender(<ShellNav setores={[]} anuncio="Atendimento: 3 pendentes." />);

    expect(screen.getByRole("status")).toHaveTextContent("Atendimento: 3 pendentes.");
  });

  describe("seletor de Setor no celular", () => {
    const CONTABIL = { slug: "contabil", nome: "Contábil" };
    const admin = [SN, RH, FINANCEIRO, CONTABIL];

    beforeEach(() => {
      ROTA_POR_SETOR.financeiro = "/financeiro";
      ROTA_POR_SETOR.contabil = "/contabil";
    });
    afterEach(() => {
      delete ROTA_POR_SETOR.financeiro;
      delete ROTA_POR_SETOR.contabil;
    });

    it("sem o destino de navegação (ou com até 3 Setores) não há seletor", () => {
      const { rerender } = render(<ShellNav setores={admin} />);
      expect(screen.queryByRole("combobox", { name: "Ir para o Setor" })).not.toBeInTheDocument();

      rerender(<ShellNav setores={[SN]} onIrParaSetor={jest.fn()} />);
      expect(screen.queryByRole("combobox", { name: "Ir para o Setor" })).not.toBeInTheDocument();

      rerender(<ShellNav setores={[SN, RH, FINANCEIRO]} onIrParaSetor={jest.fn()} />);
      expect(screen.queryByRole("combobox", { name: "Ir para o Setor" })).not.toBeInTheDocument();
    });

    it("lista só os Setores com tela, todos escolhíveis", () => {
      render(<ShellNav setores={admin} onIrParaSetor={jest.fn()} />);

      const seletor = screen.getByRole("combobox", { name: "Ir para o Setor" });
      expect(seletor).toHaveValue("");
      expect(screen.getByRole("option", { name: "Simples Nacional" })).toBeEnabled();
      expect(screen.getByRole("option", { name: "Financeiro" })).toBeEnabled();
      expect(screen.queryByRole("option", { name: /em breve/ })).not.toBeInTheDocument();
    });

    it("escolher um Setor com tela navega até ela; o Setor da tela aberta vem selecionado", async () => {
      const onIrParaSetor = jest.fn();
      const { rerender } = render(<ShellNav setores={admin} onIrParaSetor={onIrParaSetor} />);

      await userEvent.selectOptions(
        screen.getByRole("combobox", { name: "Ir para o Setor" }),
        "simples_nacional",
      );
      expect(onIrParaSetor).toHaveBeenCalledWith("/simples-nacional");

      rerender(
        <ShellNav setores={admin} onIrParaSetor={onIrParaSetor} rotaAtual="/simples-nacional" />,
      );
      expect(screen.getByRole("combobox", { name: "Ir para o Setor" })).toHaveValue(
        "simples_nacional",
      );
    });
  });

  it("mostra a engrenagem no extremo direito com os itens de configuração do Setor", () => {
    render(
      <ShellNav
        setores={[RH]}
        configuracoes={[{ rotulo: "Serviços do acompanhamento", href: "/rh/servicos" }]}
      />,
    );

    expect(screen.getByLabelText("Configurações do Setor")).toBeInTheDocument();
    expect(screen.getByText("Serviços do acompanhamento").closest("a")).toHaveAttribute(
      "href",
      "/rh/servicos",
    );
  });

  it("sem itens de configuração não há engrenagem", () => {
    render(<ShellNav setores={[RH]} />);

    expect(screen.queryByLabelText("Configurações do Setor")).not.toBeInTheDocument();
  });
});
