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
    documentos: { grupos: [], gruposDosSocios: [], ocupado: false, erro: undefined },
    podeEnviar: false,
    enviando: false,
    enviada: false,
    podeEditar: true,
    podeEnviarDaqui: true,
    acoes: {
      editar: true,
      enviar: true,
      confirmar: false,
      devolver: false,
      delegar: false,
      revogarDelegacao: false,
      concluir: false,
      gerenciarLink: false,
      cancelar: false,
      pedirCancelamento: false,
      anuirCancelamento: false,
      negarCancelamento: false,
    },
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
  it("no passo Atividade mostra a busca e as atividades escolhidas", () => {
    montar({
      passoAtual: "atividade",
      atividades: {
        termo: "",
        aoMudarTermo: jest.fn(),
        aoFecharBusca: jest.fn(),
        buscando: false,
        resultados: [],
        escolhidas: [
          {
            cnae: "4721102",
            cnaeFormatado: "4721-1/02",
            descricao: "Padaria e confeitaria",
            regime: "Simples Nacional",
            anexos: ["I"],
            fatorR: false,
            principal: true,
          },
        ],
        ocupado: false,
        erro: undefined,
        aoDefinirPrincipal: jest.fn(),
        aoAdicionarSecundaria: jest.fn(),
        aoRemover: jest.fn(),
      },
    });

    expect(screen.getByLabelText("Descrição ou CNAE")).toBeInTheDocument();
    expect(screen.getByText("Padaria e confeitaria")).toBeInTheDocument();
  });

  it("no passo Atividade, buscar, definir principal, adicionar e remover chamam o hook", async () => {
    const atividade = {
      cnae: "4721102",
      cnaeFormatado: "4721-1/02",
      descricao: "Padaria e confeitaria",
      regime: "Simples Nacional",
      anexos: ["I"],
      fatorR: false,
    };
    const atividades = {
      termo: "",
      aoMudarTermo: jest.fn(),
      aoFecharBusca: jest.fn(),
      buscando: false,
      resultados: [atividade],
      escolhidas: [{ ...atividade, cnae: "7020400", descricao: "Consultoria", principal: true }],
      ocupado: false,
      erro: undefined,
      aoDefinirPrincipal: jest.fn(),
      aoAdicionarSecundaria: jest.fn(),
      aoRemover: jest.fn(),
    };
    montar({ passoAtual: "atividade", atividades });
    const usuario = userEvent.setup();

    await usuario.type(screen.getByLabelText("Descrição ou CNAE"), "p");
    await usuario.click(screen.getByRole("button", { name: /^Definir como principal/ }));
    await usuario.click(screen.getByRole("button", { name: /^Adicionar como secundária/ }));
    await usuario.click(screen.getByRole("button", { name: /^Remover/ }));

    expect(atividades.aoMudarTermo).toHaveBeenCalledWith("p");
    expect(atividades.aoDefinirPrincipal).toHaveBeenCalledWith("4721102");
    expect(atividades.aoAdicionarSecundaria).toHaveBeenCalledWith("4721102");
    expect(atividades.aoRemover).toHaveBeenCalledWith("7020400");
  });

  it("no passo Documentos, mostra os grupos, anexa pelo hook e registra o certificado", async () => {
    const aoEscolher = jest.fn();
    const aoEscolherAvulso = jest.fn();
    const valor = montar({
      passoAtual: "documentos",
      documentos: {
        grupos: [
          {
            titulo: "Documentos da empresa",
            linhas: [
              { chave: "contrato_social", rotulo: "Contrato social", anteriores: [], aoEscolher },
            ],
          },
        ],
        avulso: {
          linhas: [],
          rotulo: "Laudo",
          aoMudarRotulo: jest.fn(),
          aoEscolher: aoEscolherAvulso,
        },
        ocupado: false,
        erro: undefined,
      },
    } as unknown as Partial<FichaDoContexto>);
    const usuario = userEvent.setup();
    const arquivo = new File(["x"], "contrato.pdf", { type: "application/pdf" });

    expect(screen.getByRole("heading", { name: "Documentos" })).toBeInTheDocument();
    expect(screen.getByText("Documentos da empresa")).toBeInTheDocument();
    await usuario.upload(screen.getByLabelText("Anexar Contrato social"), arquivo);
    await usuario.upload(screen.getByLabelText("Anexar documento em Outros"), arquivo);
    await usuario.click(screen.getByLabelText("A empresa tem certificado digital"));

    expect(aoEscolher).toHaveBeenCalledWith(arquivo);
    expect(aoEscolherAvulso).toHaveBeenCalledWith(arquivo);
    expect(valor.mudar).toHaveBeenCalledWith("documentos", {
      certificadoDigital: { tem: true, validade: "" },
    });
  });

  it("no passo Sócios, os documentos do sócio são anexados ali e não no passo Documentos", async () => {
    const aoEscolher = jest.fn();
    montar({
      passoAtual: "socios",
      documentos: {
        grupos: [],
        gruposDosSocios: [
          {
            titulo: "Documentos de Maria",
            linhas: [{ chave: "rg_e_cpf-0", rotulo: "RG e CPF", anteriores: [], aoEscolher }],
          },
        ],
        ocupado: false,
        erro: undefined,
      },
    } as unknown as Partial<FichaDoContexto>);
    const arquivo = new File(["x"], "rg.pdf", { type: "application/pdf" });

    expect(screen.getByRole("heading", { name: "Documentos de Maria" })).toBeInTheDocument();
    await userEvent.setup().upload(screen.getByLabelText("Anexar RG e CPF"), arquivo);
    expect(aoEscolher).toHaveBeenCalledWith(arquivo);
  });

  it("no passo Documentos, o erro do hook aparece como alerta", () => {
    montar({
      passoAtual: "documentos",
      documentos: {
        grupos: [],
        avulso: { linhas: [], rotulo: "", aoMudarRotulo: jest.fn(), aoEscolher: jest.fn() },
        ocupado: false,
        erro: "Arquivo grande demais.",
      },
    } as unknown as Partial<FichaDoContexto>);

    expect(screen.getByRole("alert")).toHaveTextContent("Arquivo grande demais.");
  });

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

  it.each([
    ["imovel", "Imóvel e áreas"],
    ["contatos", "Contatos"],
    ["socios", "Sócios"],
    ["valores", "Valores"],
  ])("o passo %s aparece pelo passo atual", (passo, titulo) => {
    montar({ passoAtual: passo } as Partial<FichaDoContexto>);

    expect(screen.getByRole("heading", { name: titulo })).toBeInTheDocument();
  });

  it("na Revisão, o Próximo vira Enviar e a pendência leva ao passo", async () => {
    const valor = montar({
      passoAtual: "revisao",
      ehRevisao: true,
      aoAvancar: undefined,
      aoVoltar: jest.fn(),
      podeEnviar: true,
      pendencias: [{ passoId: "contatos", rotulo: "Contatos", mensagens: ["Informe um canal."] }],
    } as Partial<FichaDoContexto>);

    expect(screen.queryByRole("button", { name: "Próximo" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Anterior" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Ir para Contatos" }));
    await userEvent.click(screen.getByRole("button", { name: "Enviar ao Admin" }));

    expect(valor.irPara).toHaveBeenCalledWith("contatos");
    expect(valor.enviar).toHaveBeenCalledTimes(1);
  });

  it("quando quem envia é o Admin, o botão diz que vai ao ADM", () => {
    montar({
      passoAtual: "revisao",
      ehRevisao: true,
      aoAvancar: undefined,
      enviaAoAdm: true,
    } as Partial<FichaDoContexto>);

    expect(screen.getByRole("button", { name: "Enviar ao ADM" })).toBeInTheDocument();
  });

  it("na Revisão sem pendência, avisa 'Nada pendente.' acima dos botões", () => {
    montar({
      passoAtual: "revisao",
      ehRevisao: true,
      aoAvancar: undefined,
    } as Partial<FichaDoContexto>);

    expect(screen.getByText("Nada pendente.")).toBeInTheDocument();
  });

  it("fora da Revisão não mostra pendências nem Enviar", () => {
    montar({
      pendencias: [{ passoId: "empresa", rotulo: "Empresa", mensagens: ["x"] }],
    } as Partial<FichaDoContexto>);

    expect(screen.queryByText("Nada pendente.")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Enviar" })).not.toBeInTheDocument();
  });

  it("logo depois de enviar, a Revisão avisa e não oferece o envio", () => {
    montar({
      passoAtual: "revisao",
      ehRevisao: true,
      aoAvancar: undefined,
      enviada: true,
      enviadaAgora: true,
      podeEnviarDaqui: false,
    } as Partial<FichaDoContexto>);

    expect(screen.getByText("O formulário foi enviado.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Enviar ao Admin" })).not.toBeInTheDocument();
  });

  it("nos estados seguintes, a Revisão não repete o aviso de envio", () => {
    montar({
      passoAtual: "revisao",
      ehRevisao: true,
      aoAvancar: undefined,
      enviada: true,
      podeEnviarDaqui: false,
    } as Partial<FichaDoContexto>);

    expect(screen.queryByText("O formulário foi enviado.")).not.toBeInTheDocument();
    expect(screen.getByText("Nada pendente.")).toBeInTheDocument();
  });

  it("devolvido ao ADM, quem não corrige vê só o aviso", () => {
    montar({ comOAdm: true } as Partial<FichaDoContexto>);

    expect(screen.getByText(/está com o ADM para correção/)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("enviada, os campos ficam desabilitados", () => {
    montar({ enviada: true, podeEditar: false });

    expect(screen.getByLabelText(/Razão social, 1ª opção/)).toBeDisabled();
  });

  it.each([
    [true, "O formulário está com o prospect. Para preenchê-lo aqui, revogue o link."],
    [false, "O formulário está com o prospect."],
  ])("com o prospect, só manda revogar quem gerencia o link (%s)", (gerenciarLink, aviso) => {
    montar({ comOProspect: true, acoes: { gerenciarLink } } as Partial<FichaDoContexto>);

    expect(screen.getByText(aviso)).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("mostra o erro do hook", () => {
    montar({ erro: "Não foi possível salvar o rascunho." });

    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível salvar o rascunho.");
  });
});
