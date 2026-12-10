import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { FichaContext, type FichaDoContexto } from "./ficha.context";
import { dadosIniciais } from "./ficha.presenter";
import { PassoDaFichaContainer } from "./passo-da-ficha.container";

function montar(parcial: Partial<FichaDoContexto> = {}) {
  const valor = {
    dados: dadosIniciais({}),
    mudar: jest.fn(),
    errosDaEmpresa: {},
    aoSairDoCampo: jest.fn(),
    passoAtual: "empresa",
    pendencias: [],
    podeEnviar: false,
    enviando: false,
    enviada: false,
    salvando: false,
    buscandoCep: false,
    aoVoltar: undefined,
    aoAvancar: jest.fn(),
    irPara: jest.fn(),
    enviar: jest.fn(),
    buscarCep: jest.fn(),
    ...parcial,
  } as unknown as FichaDoContexto;
  render(
    <FichaContext value={valor}>
      <PassoDaFichaContainer />
    </FichaContext>,
  );
  return valor;
}

describe("PassoDaFichaContainer", () => {
  it("mostra o passo atual e digitar o altera pelo hook, sem botão Salvar", async () => {
    const valor = montar();

    await userEvent.type(screen.getByLabelText(/Razão social, 1ª opção/), "A");

    expect(valor.mudar).toHaveBeenCalledWith("empresa", { razaoSocial: ["A", "", ""] });
    expect(screen.queryByRole("button", { name: "Salvar" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Próximo" })).toBeInTheDocument();
  });

  it("sair de um campo obrigatório avisa o hook, e o erro do hook fica ligado ao campo sem travar o Próximo", async () => {
    const valor = montar({
      errosDaEmpresa: { razaoSocial: "Informe o nome da empresa." },
    } as Partial<FichaDoContexto>);
    const nome = screen.getByLabelText(/Razão social, 1ª opção/);

    await userEvent.click(nome);
    await userEvent.tab();

    expect(valor.aoSairDoCampo).toHaveBeenCalledWith("razaoSocial");
    expect(nome).toBeInvalid();
    expect(nome).toHaveAccessibleDescription("Informe o nome da empresa.");
    expect(screen.getByRole("button", { name: "Próximo" })).toBeEnabled();
  });

  it("o CEP é buscado pelo hook no passo Endereço", async () => {
    const valor = montar({ passoAtual: "endereco" });

    await userEvent.click(screen.getByRole("button", { name: "Buscar CEP" }));

    expect(valor.buscarCep).toHaveBeenCalledTimes(1);
  });

  it("os passos de sócios, contatos, imóvel e valores aparecem pelo passo atual", () => {
    for (const [passo, titulo] of [
      ["imovel", "Imóvel e áreas"],
      ["contatos", "Contatos"],
      ["socios", "Sócios"],
      ["valores", "Valores"],
    ]) {
      const { unmount } = render(<span />);
      unmount();
      montar({ passoAtual: passo } as Partial<FichaDoContexto>);
      expect(screen.getByRole("heading", { name: titulo })).toBeInTheDocument();
      document.body.innerHTML = "";
    }
  });

  it("na revisão, Enviar chama o hook e a pendência leva ao passo", async () => {
    const valor = montar({
      passoAtual: "revisao",
      podeEnviar: true,
      pendencias: [{ passoId: "contatos", rotulo: "Contatos", mensagens: ["Informe um canal."] }],
    } as Partial<FichaDoContexto>);

    await userEvent.click(screen.getByRole("button", { name: "Ir para Contatos" }));
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

    expect(valor.irPara).toHaveBeenCalledWith("contatos");
    expect(valor.enviar).toHaveBeenCalledTimes(1);
  });

  it("enviada, os campos ficam desabilitados", () => {
    montar({ enviada: true });

    expect(screen.getByLabelText(/Razão social, 1ª opção/)).toBeDisabled();
  });

  it("mostra o erro do hook", () => {
    montar({ erro: "Não foi possível salvar o rascunho." });

    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível salvar o rascunho.");
  });
});
