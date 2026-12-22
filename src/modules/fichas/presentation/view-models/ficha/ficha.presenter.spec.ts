import {
  dadosIniciais,
  dadosParaSalvar,
  errosDaEmpresa,
  estaComOAdm,
  eventosDaFicha,
  mostraADiferencaDaAlteracao,
  passosDoAssistente,
  pendenciasDaFicha,
  podeEnviar,
  rotuloDoEstado,
  rotuloDoTipo,
  tipoDoAssistente,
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

    const [evento] = eventosDaFicha(
      [
        {
          id: "1",
          evento: "criada",
          atorNome: "Ana",
          motivo: null,
          envolvidoNome: null,
          criadoEm: "2026-12-10T13:00:00Z",
        },
      ],
      "abertura",
    );

    expect(evento).toMatchObject({ rotulo: "Formulário criado", autor: "Ana" });
    expect(evento.quando).toContain("10/12/2026");
  });

  it.each([
    ["abertura", "Abertura concluída"],
    ["alteracao", "Alteração concluída"],
    ["transferencia", "Transferência concluída"],
  ])("a conclusão de %s entra na linha do tempo como %s", (tipo, rotulo) => {
    const eventos = eventosDaFicha(
      [
        {
          id: "1",
          evento: "concluida",
          atorNome: "Ana",
          motivo: null,
          envolvidoNome: null,
          criadoEm: "2026-12-10T13:00:00Z",
        },
      ],
      tipo,
    );

    expect(eventos[0].rotulo).toBe(rotulo);
  });
});

describe("transferência recebida", () => {
  const TRANSFERIDA = {
    empresa: {
      cnpj: "11222333000181",
      razaoSocial: ["Padaria Boa LTDA"],
      escritorioAntigo: "Contábil Antiga",
      dataDeInicio: "2027-01-10",
      consultaEm: "2026-12-15T13:04:00.000Z",
    },
  };

  it("lê CNPJ, escritório antigo, início e dia da consulta do passo", () => {
    expect(dadosIniciais(TRANSFERIDA).empresa).toMatchObject({
      cnpj: "11222333000181",
      escritorioAntigo: "Contábil Antiga",
      dataDeInicio: "2027-01-10",
      consultaEm: "2026-12-15T13:04:00.000Z",
    });
  });

  it("a abertura não leva campos de transferência vazios ao servidor", () => {
    const salvo = dadosParaSalvar("empresa", dadosIniciais({ empresa: { razaoSocial: ["A"] } }));

    expect(salvo).not.toHaveProperty("cnpj");
    expect(salvo).not.toHaveProperty("escritorioAntigo");
    expect(salvo).not.toHaveProperty("dataDeInicio");
    expect(salvo).not.toHaveProperty("consultaEm");
  });

  it("a transferência devolve ao servidor o que a Ficha já tinha", () => {
    expect(dadosParaSalvar("empresa", dadosIniciais(TRANSFERIDA))).toMatchObject(
      TRANSFERIDA.empresa,
    );
  });

  it("só envia com CNPJ, escritório antigo e início, sem exigir a data da abertura nem o Regime", () => {
    const vazio = dadosIniciais({ empresa: { cnpj: "11222333000181" } });

    expect(podeEnviar(vazio, "transferencia")).toBe(false);
    expect(podeEnviar(dadosIniciais(TRANSFERIDA), "transferencia")).toBe(true);
    expect(podeEnviar(dadosIniciais(TRANSFERIDA), "abertura")).toBe(false);
  });

  it("as pendências da empresa são as da transferência", () => {
    const pendencias = pendenciasDaFicha(
      dadosIniciais({ empresa: { cnpj: "11222333000181" } }),
      "transferencia",
    ).find(({ passoId }) => passoId === "empresa");

    expect(pendencias?.mensagens).toEqual([
      "Informe o escritório antigo (até 200 caracteres).",
      "Informe a data de início da responsabilidade.",
    ]);
  });

  it("o erro só aparece no campo tocado e não cobra os campos da abertura", () => {
    const dados = dadosIniciais({ empresa: { cnpj: "11222333000181" } });

    expect(errosDaEmpresa(dados.empresa, new Set(), "transferencia")).toEqual({});
    expect(
      errosDaEmpresa(
        dados.empresa,
        new Set(["escritorioAntigo", "dataDeInicio", "data"]),
        "transferencia",
      ),
    ).toEqual({
      escritorioAntigo: "Informe o escritório antigo (até 200 caracteres).",
      dataDeInicio: "Informe a data de início da responsabilidade.",
    });
  });
});

describe("alteração", () => {
  it("não cobra a data nem contatos para enviar e tira da trilha o que não se altera", () => {
    const dados = dadosIniciais({ empresa: { razaoSocial: ["A Ltda"], regime: "mei" } });

    expect(podeEnviar(dados, "alteracao")).toBe(true);
    expect(pendenciasDaFicha(dados, "alteracao").map(({ passoId }) => passoId)).toEqual([]);
    expect(passosDoAssistente(true, "alteracao")).toEqual([
      "empresa",
      "atividade",
      "endereco",
      "socios",
      "valores",
      "revisao",
    ]);
  });

  it("o erro da empresa não aparece", () => {
    const dados = dadosIniciais({});

    expect(
      errosDaEmpresa(dados.empresa, new Set(["razaoSocial", "data", "regime"]), "alteracao"),
    ).toEqual({});
  });
});

describe("tipoDoAssistente", () => {
  it.each([
    ["transferencia", "transferencia"],
    ["alteracao", "alteracao"],
    ["abertura", "abertura"],
    ["baixa", "abertura"],
  ])("%s vira %s", (tipo, esperado) => {
    expect(tipoDoAssistente(tipo)).toBe(esperado);
  });
});

describe("mostraADiferencaDaAlteracao", () => {
  const alteracao = { tipo: "alteracao", clienteId: "c-1", estado: "enviada" };

  it("mostra na alteração de um Cliente em andamento", () => {
    expect(mostraADiferencaDaAlteracao(alteracao, false)).toBe(true);
  });

  it.each([
    ["com o Admin", alteracao, true],
    ["de outro tipo", { ...alteracao, tipo: "transferencia" }, false],
    ["sem Cliente", { ...alteracao, clienteId: null }, false],
    ["concluída", { ...alteracao, estado: "concluida" }, false],
    ["cancelada", { ...alteracao, estado: "cancelada" }, false],
  ])("não mostra %s", (_nome, ficha, comOAdm) => {
    expect(mostraADiferencaDaAlteracao(ficha, comOAdm)).toBe(false);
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
