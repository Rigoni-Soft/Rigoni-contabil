import {
  dadosIniciais,
  dadosParaSalvar,
  estaComOAdm,
  eventosDaFicha,
  passosDoAssistente,
  pendenciasDaFicha,
  podeEnviar,
  rotuloDoEstado,
  rotuloDoTipo,
  trilhaDoAssistente,
} from "./ficha.presenter";

describe("ficha.presenter", () => {
  it("normaliza os passos do servidor, com três opções de razão social e números como texto", () => {
    const dados = dadosIniciais({
      empresa: { razaoSocial: ["A Ltda"], regime: "mei" },
      valores: { honorariosMensais: 850.5 },
      socios: { socios: [{ tipo: "pj", nome: "H", participacao: 40, administrador: true }] },
    });

    expect(dados.empresa.razaoSocial).toEqual(["A Ltda", "", ""]);
    expect(dados.valores.honorariosMensais).toBe("850,5");
    expect(dados.socios.socios[0]).toMatchObject({
      tipo: "pj",
      participacao: "40",
      administrador: true,
    });
    expect(dados.contatos.contatos).toEqual([]);
  });

  it("mantém o id do sócio salvo e dá o índice como id ao sócio antigo, sem id", () => {
    const dados = dadosIniciais({
      socios: { socios: [{ id: "abc", nome: "A" }, { nome: "B" }] },
    });

    expect(dados.socios.socios.map((socio) => socio.id)).toEqual(["abc", "1"]);
  });

  it("prepara o que vai ao servidor: sem opções vazias, só dígitos e números", () => {
    const dados = dadosIniciais({});
    dados.empresa.razaoSocial = ["A Ltda", " ", ""];
    dados.endereco.cep = "01310-100";
    dados.socios.socios = [
      {
        id: "s1",
        tipo: "pf",
        nome: "M",
        identificacao: "529.982.247-25",
        participacao: "60,5",
        administrador: false,
      },
    ];
    dados.valores.honorariosMensais = "1.200,50";

    expect(dadosParaSalvar("empresa", dados).razaoSocial).toEqual(["A Ltda"]);
    expect(dadosParaSalvar("endereco", dados).cep).toBe("01310100");
    expect(dadosParaSalvar("socios", dados)).toEqual({
      socios: [expect.objectContaining({ identificacao: "52998224725", participacao: 60.5 })],
    });
    expect(dadosParaSalvar("valores", dados)).toMatchObject({
      honorariosMensais: 1200.5,
      irpjAnual: null,
    });
    expect(dadosParaSalvar("imovel", dados)).toHaveProperty("areaTotal", "");
  });

  it("valor inválido ou negativo vira nulo", () => {
    const dados = dadosIniciais({});
    dados.valores.balancoAnual = "abc";
    dados.valores.irpjAnual = "-5";

    expect(dadosParaSalvar("valores", dados)).toMatchObject({
      balancoAnual: null,
      irpjAnual: null,
    });
  });

  it("aponta as pendências por passo: empresa, contatos e soma dos sócios", () => {
    const dados = dadosIniciais({});
    dados.empresa.email = "sem-arroba";
    dados.socios.socios = [
      {
        id: "s1",
        tipo: "pf",
        nome: "A",
        identificacao: "",
        participacao: "30",
        administrador: false,
      },
    ];

    const pendencias = pendenciasDaFicha(dados);

    expect(pendencias.map((p) => p.passoId)).toEqual(["empresa", "contatos", "socios"]);
    expect(pendencias[0].mensagens).toEqual([
      "Informe o nome da empresa.",
      "Informe a data.",
      "Informe o Regime.",
      "O e-mail está inválido.",
    ]);
  });

  it("cada contato precisa de telefone ou e-mail, mesmo que outro tenha canal", () => {
    const dados = dadosIniciais({});
    dados.contatos.contatos = [
      { nome: "A", telefone: "11999990000", email: "" },
      { nome: "B", telefone: " ", email: "" },
    ];

    const pendencia = pendenciasDaFicha(dados).find((p) => p.passoId === "contatos");

    expect(pendencia?.mensagens).toEqual(["O contato 2 precisa de telefone ou e-mail."]);
  });

  it("sem pendência quando a ficha está em ordem", () => {
    const dados = dadosIniciais({});
    dados.empresa = {
      ...dados.empresa,
      razaoSocial: ["A", "", ""],
      data: "2026-12-15",
      regime: "mei",
    };
    dados.contatos.contatos = [{ nome: "", telefone: "11999990000", email: "" }];
    dados.socios.socios = [
      {
        id: "s1",
        tipo: "pf",
        nome: "A",
        identificacao: "",
        participacao: "100",
        administrador: true,
      },
    ];

    expect(pendenciasDaFicha(dados)).toEqual([]);
    expect(podeEnviar(dados)).toBe(true);
  });

  it("a trilha marca atual e pendente; Valores some para quem não os vê", () => {
    const pendencias = [{ passoId: "empresa", rotulo: "Empresa", mensagens: ["x"] }];

    const trilha = trilhaDoAssistente(false, "endereco", pendencias, false);

    expect(trilha.map((p) => p.id)).toEqual([
      "empresa",
      "atividade",
      "endereco",
      "imovel",
      "contatos",
      "socios",
      "documentos",
      "revisao",
    ]);
    expect(trilha.find((p) => p.id === "endereco")?.atual).toBe(true);
    expect(trilha.find((p) => p.id === "empresa")?.pendente).toBe(true);
    expect(trilha.find((p) => p.id === "revisao")?.pendente).toBe(true);
    const semPendencia = trilhaDoAssistente(false, "revisao", [], false);
    expect(semPendencia.find((p) => p.id === "revisao")?.pendente).toBe(false);
    const enviada = trilhaDoAssistente(false, "revisao", pendencias, true);
    expect(enviada.find((p) => p.id === "revisao")?.pendente).toBe(false);
    expect(passosDoAssistente(true)).toContain("valores");
  });

  it("rotula tipo, estado e eventos, com data no fuso de São Paulo", () => {
    expect(rotuloDoTipo("abertura")).toBe("Abertura");
    expect(rotuloDoEstado("aguardando_confirmacao")).toBe("Aguardando confirmação");
    expect(rotuloDoTipo("x")).toBe("x");

    const [evento] = eventosDaFicha([
      {
        id: "1",
        evento: "criada",
        atorNome: "Ana",
        motivo: null,
        envolvidoNome: null,
        criadoEm: "2026-12-10T13:00:00Z",
      },
    ]);

    expect(evento).toMatchObject({ rotulo: "Formulário criado", autor: "Ana" });
    expect(evento.quando).toContain("10/12/2026");
  });
});

describe("estaComOAdm", () => {
  const ADM = { papel: "funcionario", setor: "administrativo" } as const;
  const SOCIETARIO = { papel: "funcionario", setor: "societario" } as const;
  const ADMIN = { papel: "admin", setor: "administrativo" } as const;

  it("devolvido, quem não corrige deixa de ver os passos", () => {
    expect(estaComOAdm("devolvida", ADMIN as never)).toBe(true);
    expect(estaComOAdm("devolvida", SOCIETARIO as never)).toBe(true);
    expect(estaComOAdm("devolvida", ADM as never)).toBe(false);
  });

  it("fora da devolução ninguém perde os passos", () => {
    expect(estaComOAdm("rascunho", ADMIN as never)).toBe(false);
  });
});
