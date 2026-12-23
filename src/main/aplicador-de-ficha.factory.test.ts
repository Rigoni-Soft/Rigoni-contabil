import { AplicadorDeFichaNoClienteAdapter } from "@/main/aplicador-de-ficha.factory";
import { SupabaseClienteDaFichaRepository } from "@/modules/clientes/infra/repositories/cliente-da-ficha.repository";
import { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import { NotificadorDeFichaGateway } from "@/modules/fichas/infra/gateways/notificador-de-ficha.gateway";
import { SupabaseFichaRepository } from "@/modules/fichas/infra/repositories/ficha.repository";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ValidationError } from "@/shared/errors/validation.error";

import {
  adminDoBanco,
  entrarComoAtor,
  prepararAtores,
  removerAtores,
} from "../../test-support/atores-de-acesso";
import { CASOS_DA_FICHA, type CasoDaFicha } from "../../test-support/casos-de-acesso-da-ficha";
import { CATALOGO_INICIAL_DE_PROVIDENCIAS } from "../../test-support/catalogo-de-providencias-inicial";
import { criarClienteDeTeste, removerClientesDeTeste } from "../../test-support/clientes-de-teste";
import { FICHA_CONFIRMAVEL } from "../../test-support/fichas-falsas";

const CNPJS = [
  "11222333000181",
  "45723174000110",
  "04252011000110",
  "11222333000262",
  "11222333000343",
  "11222333000424",
  "11222333000505",
  "11222333000696",
  "11222333000777",
  "11222333000858",
  "11222333000939",
  "11222333001070",
  "11222333001150",
  "11222333001230",
  "11222333001310",
  "11222333001400",
  "11222333001583",
  "11222333001664",
  "11222333001745",
  "11222333001826",
  "11222333001907",
  "11222333002040",
  "11222333002125",
  "11222333002206",
  "77889900000166",
  "77889900000247",
  "77889900000328",
  "77889900000409",
];

const ator = (nome: string): CasoDaFicha => {
  const caso = CASOS_DA_FICHA.find((item) => item.nome === nome);
  if (!caso) throw new Error(`Caso desconhecido: ${nome}`);
  return caso;
};

const repositorioDe = async (nome: string) =>
  new SupabaseFichaRepository(await entrarComoAtor(ator(nome)));
const notificarComo = async (nome: string, fichaId: string) =>
  new NotificadorDeFichaGateway(await entrarComoAtor(ator(nome))).notificar(fichaId);
const aplicador = () =>
  new AplicadorDeFichaNoClienteAdapter(
    new SupabaseFichaRepository(adminDoBanco()),
    new SupabaseClienteDaFichaRepository(adminDoBanco()),
  );
const idDe = async (nome: string) => {
  const { data, error } = await (await entrarComoAtor(ator(nome))).auth.getUser();
  if (error) throw new Error(error.message);
  return data.user.id;
};

const idsCriados: string[] = [];

const PASSOS = {
  ...FICHA_CONFIRMAVEL,
  empresa: { ...FICHA_CONFIRMAVEL.empresa, email: "contato@padaria.test", porte: "me" },
  endereco: { cep: "85800000", logradouro: "Rua A", uf: "pr", cidade: "Cascavel" },
  contatos: {
    contatos: [
      { nome: "Sócia de Teste", telefone: "(45) 99999-0001", email: "socia@padaria.test" },
    ],
  },
  valores: { honorariosMensais: 850 },
};

async function fichaConfirmada(
  passos: Record<string, Record<string, unknown>> = PASSOS,
  cumprir = true,
  tipo: "abertura" | "transferencia" | "baixa" = "abertura",
  verificar = true,
) {
  const id = crypto.randomUUID();
  idsCriados.push(id);
  const adm = await repositorioDe("Funcionário do ADM");
  const ficha = Ficha.builder().comId(id).comTipo(tipo).comCriadaPor("qualquer").build();
  if (!ficha.ok) throw new Error(ficha.error.message);
  const resultados = [await adm.criar(ficha.value)];
  for (const [passo, dados] of Object.entries(passos)) {
    resultados.push(await adm.salvarPasso(id, passo, dados));
  }
  resultados.push(await adm.enviar(id), await (await repositorioDe("Admin")).confirmar(id));
  await notificarComo("Admin", id);
  if (verificar) {
    resultados.push(await (await repositorioDe("Funcionário do Societário")).verificar(id));
  }
  const falha = resultados.find((resultado) => !resultado.ok);
  if (falha && !falha.ok) throw new Error(falha.error.message);
  if (verificar && cumprir) await cumprirObrigatorias(id);
  return id;
}

async function cumprirObrigatorias(fichaId: string, exceto: string[] = []) {
  const marcadoPor = await idDe("Funcionário do Societário");
  const { error } = await adminDoBanco()
    .from("ficha_providencias")
    .insert(
      CATALOGO_INICIAL_DE_PROVIDENCIAS.filter(
        (modelo) => modelo.obrigatoria && !exceto.includes(modelo.chave),
      ).map((modelo) => ({
        ficha_id: fichaId,
        chave: modelo.chave,
        estado: "feito",
        valor: modelo.valor === null ? null : "1234",
        marcado_por: marcadoPor,
      })),
    );
  if (error) throw new Error(error.message);
}

const concluir = async (
  fichaId: string,
  cnpj: string,
  nome = "Funcionário do Societário",
  tipo: "abertura" | "transferencia" | "alteracao" | "baixa" = "abertura",
) => aplicador().aplicar({ fichaId, tipo, cnpj, atorId: await idDe(nome) });

const concluirEAvisar = async (...args: Parameters<typeof concluir>) => {
  const concluida = await concluir(...args);
  if (!concluida.ok) throw new Error(concluida.error.message);
  await notificarComo("Funcionário do Societário", args[0]);
};

const anexarAlteracaoContratual = async (fichaId: string, doCliente: string) => {
  const { error } = await adminDoBanco()
    .from("ficha_documentos")
    .insert({
      id: crypto.randomUUID(),
      ficha_id: fichaId,
      categoria: "alteracoes_contratuais",
      versao: 1,
      caminho: `${doCliente}/alteracoes-contratuais/${crypto.randomUUID()}.pdf`,
      nome_do_arquivo: "alteracao.pdf",
      tipo_mime: "application/pdf",
      tamanho_em_bytes: 10,
      enviado_por: await idDe("Funcionário do Societário"),
    });
  if (error) throw new Error(error.message);
};

const linhas = async (tabela: string, coluna: string, valor: string, colunas = "*") => {
  const { data, error } = await adminDoBanco().from(tabela).select(colunas).eq(coluna, valor);
  if (error) throw new Error(`${tabela}: ${error.message}`);
  return data as unknown as Record<string, unknown>[];
};

const clientesComCnpj = (cnpj: string) => linhas("clientes", "cnpj", cnpj);

beforeAll(async () => {
  await removerClientesDeTeste(CNPJS);
  await prepararAtores(CASOS_DA_FICHA);
});

afterAll(async () => {
  await removerClientesDeTeste(CNPJS);
  const admin = adminDoBanco();
  await admin.from("fichas").delete().in("id", idsCriados);
  await admin.from("registros_auditoria").delete().in("alvo", idsCriados);
  await removerAtores(CASOS_DA_FICHA);
});

describe("avisos da conclusão", () => {
  const SOCIETARIO = "Funcionário do Societário";
  const idsDosAvisos = async (tipo: string, clienteId: string) => {
    const avisos = await linhas("notificacoes", "cliente_id", clienteId);
    return avisos.filter((aviso) => aviso.tipo === tipo);
  };
  const recebedores = async (avisos: Record<string, unknown>[]) => {
    const { data, error } = await adminDoBanco()
      .from("perfis")
      .select("id, papel, setor")
      .in(
        "id",
        avisos.map((aviso) => aviso.destinatario_id),
      );
    if (error) throw new Error(error.message);
    return data;
  };

  it.each([
    ["abertura", "77889900000409", {}],
    [
      "transferencia",
      "77889900000166",
      { dataDeInicio: "2026-03-01", escritorioAntigo: "Escritório Antigo Ltda" },
    ],
  ] as const)(
    "o novo cliente da %s ganha os dados, sem linha repetida",
    async (tipo, cnpj, extras) => {
      const id = await fichaConfirmada(
        { ...PASSOS, empresa: { ...PASSOS.empresa, cnpj, ...extras } },
        true,
        tipo,
      );
      await concluirEAvisar(id, cnpj, SOCIETARIO, tipo);
      const [cliente] = await clientesComCnpj(cnpj);

      const avisos = await idsDosAvisos("novo_cliente", cliente.id as string);

      expect(avisos.length).toBeGreaterThan(0);
      expect(new Set(avisos.map((aviso) => aviso.destinatario_id)).size).toBe(avisos.length);
      expect(avisos[0].dados).toMatchObject({
        origem: tipo,
        cnpj,
        email: "contato@padaria.test",
        ...extras,
      });
      expect(Object.hasOwn(avisos[0].dados as object, "escritorioAntigo")).toBe(
        tipo === "transferencia",
      );
    },
  );

  it("a baixa avisa o Líder de cada Setor e o Responsável, sem Recepção nem Admin", async () => {
    const clienteId = await criarClienteDeTeste("77889900000247", "simples_nacional");
    const responsavel = await idDe("Funcionário do SN Responsável");
    const { error } = await adminDoBanco()
      .from("cliente_responsaveis")
      .insert({ cliente_id: clienteId, setor: "simples_nacional", responsavel_id: responsavel });
    if (error) throw new Error(error.message);
    const id = await baixaPronta(clienteId);

    await concluirEAvisar(id, "77889900000247", SOCIETARIO, "baixa");
    const avisos = await idsDosAvisos("cliente_baixado", clienteId);
    const quem = await recebedores(avisos);

    expect(avisos[0].dados).toMatchObject({ dataDeFim: "2026-12-31", cnpj: "77889900000247" });
    expect(quem.map((perfil) => perfil.id)).toContain(responsavel);
    expect(quem.map((perfil) => perfil.id)).not.toContain(
      await idDe("Funcionário do SN não Responsável"),
    );
    expect(quem.map((perfil) => perfil.id)).toContain(await idDe("Líder do RH"));
    expect(quem.map((perfil) => perfil.papel)).not.toContain("admin");
    expect(quem.map((perfil) => perfil.id)).not.toContain(await idDe("Líder da Recepção"));
    expect(quem.map((perfil) => perfil.id)).not.toContain(await idDe(SOCIETARIO));
  });

  it("a troca de Regime diz o anterior e o novo, e a alteração sem troca não avisa", async () => {
    const clienteId = await criarClienteDeTeste("77889900000328", "lucro_presumido");
    const trocada = await alteracaoPronta(clienteId, "lucro_real");

    await concluirEAvisar(trocada, "77889900000328", SOCIETARIO, "alteracao");
    const depoisDaTroca = await idsDosAvisos("regime_alterado", clienteId);
    const semTroca = await alteracaoPronta(clienteId, "lucro_real");
    await concluirEAvisar(semTroca, "77889900000328", SOCIETARIO, "alteracao");

    expect(depoisDaTroca[0].dados).toMatchObject({
      regimeAnterior: "lucro_presumido",
      regimeNovo: "lucro_real",
    });
    expect((await recebedores(depoisDaTroca)).map((perfil) => perfil.id)).toContain(
      await idDe("Líder do RH"),
    );
    expect(await idsDosAvisos("regime_alterado", clienteId)).toHaveLength(depoisDaTroca.length);
  });

  async function alteracaoPronta(clienteId: string, regime: string) {
    const id = crypto.randomUUID();
    idsCriados.push(id);
    const adm = await repositorioDe("Funcionário do ADM");
    const ficha = Ficha.builder().comId(id).comTipo("alteracao").comCriadaPor("qualquer").build();
    if (!ficha.ok) throw new Error(ficha.error.message);
    const criada = await adm.criarDeAlteracao(ficha.value, clienteId);
    if (!criada.ok) throw new Error(criada.error.message);
    const lida = await adm.buscarPorId(id);
    if (!lida.ok || !lida.value) throw new Error("Ficha sumiu");
    const empresa = { ...(lida.value.passos.empresa as Record<string, unknown>), regime };
    const resultados = [
      await adm.salvarPasso(id, "empresa", empresa),
      await adm.salvarPasso(id, "endereco", PASSOS.endereco),
      await adm.enviar(id),
      await (await repositorioDe("Admin")).confirmar(id),
      await (await repositorioDe(SOCIETARIO)).verificar(id),
    ];
    const falha = resultados.find((resultado) => !resultado.ok);
    if (falha && !falha.ok) throw new Error(falha.error.message);
    if (regime !== lida.value.passos.empresa?.regime) {
      await anexarAlteracaoContratual(id, clienteId);
    }
    await cumprirObrigatorias(id);
    return id;
  }

  async function baixaPronta(clienteId: string) {
    const id = crypto.randomUUID();
    idsCriados.push(id);
    const adm = await repositorioDe("Funcionário do ADM");
    const ficha = Ficha.builder().comId(id).comTipo("baixa").comCriadaPor("qualquer").build();
    if (!ficha.ok) throw new Error(ficha.error.message);
    const resultados = [
      await adm.criarDeBaixa(ficha.value, clienteId),
      await adm.salvarPasso(id, "baixa", { dataDeFim: "2026-12-31", motivo: "Encerrou" }),
      await adm.enviar(id),
      await (await repositorioDe("Admin")).confirmar(id),
      await (await repositorioDe(SOCIETARIO)).verificar(id),
    ];
    const falha = resultados.find((resultado) => !resultado.ok);
    if (falha && !falha.ok) throw new Error(falha.error.message);
    await cumprirObrigatorias(id);
    return id;
  }
});

describe("verificação do Societário", () => {
  let id: string;

  beforeAll(async () => {
    id = await fichaConfirmada(PASSOS, false, "abertura", false);
  });

  it("avisa o Societário e o ADM quando o Admin confirma, com o tipo e o nome da empresa", async () => {
    const avisos = await linhas("notificacoes", "ficha_id", id);
    const paraOSocietario = avisos.filter(
      (aviso) => aviso.destinatario_id !== undefined && aviso.tipo === "formulario_confirmado",
    );
    const societario = await idDe("Funcionário do Societário");

    expect(paraOSocietario.map((aviso) => aviso.destinatario_id)).toContain(societario);
    expect(paraOSocietario.map((aviso) => aviso.destinatario_id)).toContain(
      await idDe("Funcionário do ADM"),
    );
    expect(paraOSocietario[0].mensagem).toBe("Abertura de empresa: Padaria Pão Quente Ltda");
  });

  it.each([
    ["abertura" as const, "Abertura de empresa: Padaria Pão Quente Ltda"],
    ["transferencia" as const, "Transferência: Padaria Pão Quente Ltda"],
    ["baixa" as const, "Baixa: Padaria Pão Quente Ltda"],
  ])("o aviso de %s diz o tipo", async (tipo, mensagem) => {
    const passos =
      tipo === "baixa" ? { ...PASSOS, baixa: { dataDeFim: "2026-12-31", motivo: "x" } } : PASSOS;
    const outra = await fichaConfirmada(passos, false, tipo, false);

    const avisos = await linhas("notificacoes", "ficha_id", outra);

    expect(avisos.find((aviso) => aviso.tipo === "formulario_confirmado")?.mensagem).toBe(mensagem);
  });

  it("o banco não deixa o Societário alterar o formulário antes de verificar", async () => {
    const recusada = await (
      await repositorioDe("Funcionário do Societário")
    ).salvarPasso(id, "empresa", PASSOS.empresa);

    expect(recusada.ok).toBe(false);
  });

  it("o banco não conclui a Ficha que não foi verificada", async () => {
    const { error } = await adminDoBanco()
      .from("fichas")
      .update({ estado: "concluida" })
      .eq("id", id);

    expect(error?.code).toBe("55000");
  });

  it.each(["Admin", "Funcionário do ADM"])("%s não verifica", async (nome) => {
    const recusada = await (await repositorioDe(nome)).verificar(id);

    expect(!recusada.ok && recusada.error).toBeInstanceOf(ForbiddenError);
  });

  it("o Societário verifica uma vez, e devolver apaga a verificação", async () => {
    const societario = await repositorioDe("Funcionário do Societário");

    expect((await societario.verificar(id)).ok).toBe(true);
    const repetida = await societario.verificar(id);
    expect(!repetida.ok && repetida.error).toBeInstanceOf(ConflictError);

    expect((await societario.devolver(id, "Falta o contrato.")).ok).toBe(true);
    expect((await linhas("fichas", "id", id))[0].verificada_em).toBeNull();
  });

  afterAll(async () => {
    await adminDoBanco().from("fichas").delete().eq("id", id);
  });
});

describe("conclusão da abertura", () => {
  let fichaId: string;
  let clienteId: string;

  beforeAll(async () => {
    fichaId = await fichaConfirmada();
    const concluida = await concluir(fichaId, CNPJS[0]);
    if (!concluida.ok) throw new Error(concluida.error.message);
    clienteId = concluida.value.clienteId;
  });

  it("grava o Cliente com as tabelas ligadas e conclui o formulário", async () => {
    const [cliente] = await linhas("clientes", "id", clienteId);
    const [ficha] = await linhas("fichas", "id", fichaId);

    expect(cliente).toMatchObject({
      empresa: "Padaria Pão Quente Ltda",
      cnpj: CNPJS[0],
      regime: "simples_nacional",
      email: "contato@padaria.test",
      origem: "abertura",
      data_inicio_responsabilidade: "2026-12-15",
      cep: "85800000",
      uf: "PR",
    });
    expect(ficha).toMatchObject({ estado: "concluida", cliente_id: clienteId });
    expect(await linhas("cliente_socios", "cliente_id", clienteId)).toHaveLength(1);
    expect(await linhas("cliente_atividades", "cliente_id", clienteId)).toHaveLength(1);
    expect(await linhas("cliente_valores", "cliente_id", clienteId)).toHaveLength(1);
    expect(await linhas("cliente_cadastro_operacional_sn", "cliente_id", clienteId)).toHaveLength(
      1,
    );
  });

  it("cria o Contato com o ADM como dono e o Setor URA", async () => {
    const [contato] = await linhas("cliente_contatos", "cliente_id", clienteId);

    expect(contato).toMatchObject({ nome: "Sócia de Teste", dono_setor: "administrativo" });
    const setores = await linhas("cliente_contato_setores", "contato_id", contato.id as string);
    expect(setores.map((linha) => linha.setor).sort()).toEqual(["administrativo", "ura"]);
  });

  it("grava os eventos de Mudança de cadastro com a referência da Ficha", async () => {
    const eventos = await linhas("mudancas_de_cadastro", "cliente_id", clienteId);

    expect(eventos.map((evento) => evento.campo).sort()).toEqual([
      "cnpj",
      "email",
      "empresa",
      "regime",
    ]);
    expect(eventos.every((evento) => evento.ficha_id === fichaId)).toBe(true);
  });

  it("avisa os Setores do novo Cliente", async () => {
    const avisos = await linhas("notificacoes", "cliente_id", clienteId);

    expect(avisos.length).toBeGreaterThan(0);
  });

  it("não conclui duas vezes", async () => {
    const repetida = await concluir(fichaId, CNPJS[1]);

    expect(!repetida.ok && repetida.error).toBeInstanceOf(ConflictError);
  });

  it("CNPJ de Cliente existente é recusado e diz qual é o Cliente", async () => {
    const outra = await fichaConfirmada({
      ...PASSOS,
      contatos: { contatos: [] },
    });

    const concluida = await concluir(outra, CNPJS[0]);

    expect(!concluida.ok && concluida.error).toBeInstanceOf(ValidationError);
    expect(!concluida.ok && (concluida.error as ValidationError).fields).toEqual({
      clienteId: [clienteId],
    });
    expect((await linhas("fichas", "id", outra))[0].estado).toBe("confirmada");
  });
});

describe("recusas", () => {
  it("CNPJ de outra Ficha em andamento é recusado e diz qual é a Ficha", async () => {
    const emAndamento = await fichaConfirmada();
    await adminDoBanco()
      .from("ficha_passos")
      .update({ dados: { ...PASSOS.empresa, cnpj: "04.252.011/0001-10" } })
      .eq("ficha_id", emAndamento)
      .eq("passo", "empresa");
    const outra = await fichaConfirmada();

    const concluida = await concluir(outra, CNPJS[2]);

    expect(!concluida.ok && (concluida.error as ValidationError).fields).toEqual({
      fichaId: [emAndamento],
    });
    expect(await clientesComCnpj(CNPJS[2])).toHaveLength(0);
  });

  it("passo alterado depois da leitura recusa a conclusão e não cria Cliente", async () => {
    const id = await fichaConfirmada();
    const fichas = new SupabaseFichaRepository(adminDoBanco());
    const ler = fichas.buscarPorId.bind(fichas);
    fichas.buscarPorId = async (fichaId) => {
      const lida = await ler(fichaId);
      await adminDoBanco()
        .from("ficha_passos")
        .update({ dados: { ...PASSOS.empresa, nomeFantasia: "Mudou no meio" } })
        .eq("ficha_id", fichaId)
        .eq("passo", "empresa");
      return lida;
    };
    const comLeituraVelha = new AplicadorDeFichaNoClienteAdapter(
      fichas,
      new SupabaseClienteDaFichaRepository(adminDoBanco()),
    );

    const concluida = await comLeituraVelha.aplicar({
      fichaId: id,
      tipo: "abertura",
      cnpj: CNPJS[1],
      atorId: await idDe("Funcionário do Societário"),
    });

    expect(!concluida.ok && concluida.error).toBeInstanceOf(ConflictError);
    expect(await clientesComCnpj(CNPJS[1])).toHaveLength(0);
    expect((await linhas("fichas", "id", id))[0].estado).toBe("confirmada");
  });

  it("uma falha no meio não deixa Cliente nem Ficha concluída", async () => {
    const id = await fichaConfirmada();
    const repetido = { nome: "A", telefone: "(45) 99999-0002" };
    await adminDoBanco()
      .from("ficha_passos")
      .update({ dados: { contatos: [repetido, repetido] } })
      .eq("ficha_id", id)
      .eq("passo", "contatos");

    const concluida = await concluir(id, CNPJS[1]);

    expect(!concluida.ok && concluida.error).toBeInstanceOf(ValidationError);
    expect(await clientesComCnpj(CNPJS[1])).toHaveLength(0);
    expect((await linhas("fichas", "id", id))[0].estado).toBe("confirmada");
  });

  it.each(["Admin", "Líder do ADM", "Líder do SN"])("%s não conclui", async (nome) => {
    const id = await fichaConfirmada();

    const concluida = await concluir(id, CNPJS[1], nome);

    expect(!concluida.ok && concluida.error).toBeInstanceOf(ForbiddenError);
  });

  it.each(["Admin", "Líder do Societário"])(
    "%s não cria Cliente fora de uma Ficha",
    async (nome) => {
      const supabase = await entrarComoAtor(ator(nome));
      const argumentos = {
        p_id: crypto.randomUUID(),
        p_empresa: "Fora da Ficha",
        p_cnpj: CNPJS[1],
        p_regime: "mei",
        p_contrato_social_caminho: null,
        p_alteracoes: [],
      };

      const antigo = await supabase.rpc("criar_cliente", argumentos);
      const gravador = await supabase.rpc("gravar_cliente_da_ficha", {
        p_id: argumentos.p_id,
        p_dados: {},
      });
      const conclusao = await supabase.rpc("concluir_ficha_de_abertura", {
        p_ficha_id: argumentos.p_id,
        p_ator_id: argumentos.p_id,
        p_cliente_id: argumentos.p_id,
        p_dados: {},
        p_passos: {},
      });
      const direto = await supabase
        .from("clientes")
        .insert({ id: argumentos.p_id, empresa: "x", cnpj: CNPJS[1], regime: "mei" });

      expect([
        antigo.error?.code,
        gravador.error?.code,
        conclusao.error?.code,
        direto.error?.code,
      ]).toEqual(["42501", "42501", "42501", "42501"]);
    },
  );
});

describe("providências na conclusão", () => {
  const CNPJ_DAS_PROVIDENCIAS = [CNPJS[1]];

  async function clienteDaConclusao(fichaId: string, cnpj: string) {
    const concluida = await concluir(fichaId, cnpj);
    if (!concluida.ok) throw new Error(concluida.error.message);
    return concluida.value.clienteId;
  }

  it("não conclui com obrigatória a fazer e diz qual falta", async () => {
    const id = await fichaConfirmada(PASSOS, false);
    await cumprirObrigatorias(id, ["procuracao_do_escritorio"]);

    const concluida = await concluir(id, CNPJ_DAS_PROVIDENCIAS[0]);

    expect(!concluida.ok && concluida.error).toBeInstanceOf(ValidationError);
    expect(!concluida.ok && concluida.error.message).toContain("Procuração do escritório");
    expect(await clientesComCnpj(CNPJ_DAS_PROVIDENCIAS[0])).toHaveLength(0);
    expect((await linhas("fichas", "id", id))[0].estado).toBe("confirmada");
  });

  it("o documento anexado cumpre a providência, sem marcar nada", async () => {
    const id = await fichaConfirmada(PASSOS, false);
    await cumprirObrigatorias(id, ["contrato_de_prestacao"]);
    const { error } = await adminDoBanco()
      .from("ficha_documentos")
      .insert({
        id: crypto.randomUUID(),
        ficha_id: id,
        categoria: "contrato_de_prestacao",
        versao: 1,
        caminho: `${id}/contrato.pdf`,
        nome_do_arquivo: "contrato.pdf",
        tipo_mime: "application/pdf",
        tamanho_em_bytes: 10,
        enviado_por: await idDe("Funcionário do Societário"),
      });
    if (error) throw new Error(error.message);

    const clienteId = await clienteDaConclusao(id, CNPJ_DAS_PROVIDENCIAS[0]);

    expect(await linhas("clientes", "id", clienteId)).toHaveLength(1);
  });

  it("as postergáveis seguem para o Cliente e as obrigatórias não", async () => {
    const id = await fichaConfirmada();
    const clienteId = await clienteDaConclusao(id, CNPJS[4]);

    const doCliente = await linhas("cliente_providencias", "cliente_id", clienteId);

    expect(doCliente.map((linha) => linha.chave).sort()).toEqual([
      "alvara",
      "bombeiros",
      "ponto_de_referencia",
      "protocolo_da_abertura",
      "vigilancia_sanitaria",
      "vinculo_com_a_prefeitura",
    ]);
    expect(doCliente.every((linha) => linha.estado === "a_fazer")).toBe(true);
    expect(doCliente.find((linha) => linha.chave === "vinculo_com_a_prefeitura")).toMatchObject({
      acesso_a_portal: true,
      valor_tipo: "protocolo",
    });
  });

  it("grava no Cliente o protocolo e o código no sistema contábil", async () => {
    const id = await fichaConfirmada();
    await adminDoBanco()
      .from("ficha_providencias")
      .insert({
        ficha_id: id,
        chave: "protocolo_da_abertura",
        estado: "feito",
        valor: "PROT-2026-1",
        marcado_por: await idDe("Funcionário do Societário"),
      });

    const clienteId = await clienteDaConclusao(id, CNPJS[3]);

    const [cliente] = await linhas("clientes", "id", clienteId);
    expect(cliente).toMatchObject({
      protocolo: "PROT-2026-1",
      codigo_no_sistema_contabil: "1234",
    });
  });
});

describe("conclusão da transferência recebida", () => {
  const EMPRESA = {
    ...FICHA_CONFIRMAVEL.empresa,
    cnpj: CNPJS[5],
    escritorioAntigo: "Contábil Antiga",
    dataDeInicio: "2027-01-10",
  };
  const PASSOS_DA_TRANSFERENCIA = { ...PASSOS, empresa: EMPRESA };
  const SOCIETARIO = "Funcionário do Societário";

  const transferencia = (
    passos: Record<string, Record<string, unknown>> = PASSOS_DA_TRANSFERENCIA,
  ) => fichaConfirmada(passos, true, "transferencia");

  it("grava a origem, o escritório antigo e a data de início no Cliente", async () => {
    const id = await transferencia();

    const concluida = await concluir(id, CNPJS[5], SOCIETARIO, "transferencia");

    expect(concluida.ok).toBe(true);
    if (!concluida.ok) return;
    const [cliente] = await linhas("clientes", "id", concluida.value.clienteId);
    expect(cliente).toMatchObject({
      cnpj: CNPJS[5],
      origem: "transferencia",
      escritorio_antigo: "Contábil Antiga",
      data_inicio_responsabilidade: "2027-01-10",
      data_fim_responsabilidade: null,
    });
    const [ficha] = await linhas("fichas", "id", id);
    expect(ficha).toMatchObject({ estado: "concluida", cliente_id: concluida.value.clienteId });
  });

  it("a data de início futura deixa o Cliente a iniciar", async () => {
    const [cliente] = await linhas("clientes", "cnpj", CNPJS[5]);

    const { data, error } = await adminDoBanco().rpc("situacao_do_cliente", {
      p_inicio: cliente.data_inicio_responsabilidade,
      p_fim: cliente.data_fim_responsabilidade,
    });

    expect(error).toBeNull();
    expect(data).toBe("a_iniciar");
  });

  it("recusa a transferência sem escritório antigo, sem criar Cliente", async () => {
    const id = await transferencia({
      ...PASSOS,
      empresa: { ...EMPRESA, cnpj: CNPJS[6], escritorioAntigo: "" },
    });

    const concluida = await concluir(id, CNPJS[6], SOCIETARIO, "transferencia");

    expect(concluida.ok).toBe(false);
    expect(await clientesComCnpj(CNPJS[6])).toHaveLength(0);
  });

  it("recusa o CNPJ que não é o do formulário", async () => {
    const id = await transferencia({ ...PASSOS, empresa: { ...EMPRESA, cnpj: CNPJS[6] } });

    const concluida = await concluir(id, CNPJS[7], SOCIETARIO, "transferencia");

    expect(concluida.ok).toBe(false);
    expect(await clientesComCnpj(CNPJS[7])).toHaveLength(0);
  });

  it("a origem gravada tem de ser a do tipo da Ficha", async () => {
    const id = await transferencia({ ...PASSOS, empresa: { ...EMPRESA, cnpj: CNPJS[6] } });

    const { error } = await adminDoBanco().rpc("concluir_ficha_de_abertura", {
      p_ficha_id: id,
      p_ator_id: await idDe(SOCIETARIO),
      p_cliente_id: crypto.randomUUID(),
      p_dados: { cnpj: CNPJS[6], origem: "abertura" },
      p_passos: {},
    });

    expect(error?.message).toContain("origem do Cliente difere");
  });
});

describe("Ficha de alteração", () => {
  const SOCIETARIO = "Funcionário do Societário";
  let clienteId: string;

  beforeAll(async () => {
    clienteId = await criarClienteDeTeste(CNPJS[8], "simples_nacional");
  });

  async function alteracaoConfirmada(
    propor: (passos: Record<string, Record<string, unknown>>) => void,
    passosSalvos = ["empresa", "endereco"],
    doCliente = clienteId,
  ) {
    const id = crypto.randomUUID();
    idsCriados.push(id);
    const adm = await repositorioDe("Funcionário do ADM");
    const ficha = Ficha.builder().comId(id).comTipo("alteracao").comCriadaPor("qualquer").build();
    if (!ficha.ok) throw new Error(ficha.error.message);
    const criada = await adm.criarDeAlteracao(ficha.value, doCliente);
    if (!criada.ok) throw new Error(criada.error.message);
    const lida = await adm.buscarPorId(id);
    if (!lida.ok || !lida.value) throw new Error("Ficha sumiu");
    const passos = JSON.parse(JSON.stringify(lida.value.passos)) as Record<
      string,
      Record<string, unknown>
    >;
    propor(passos);
    for (const passo of passosSalvos) {
      const salvo = await adm.salvarPasso(id, passo, passos[passo]);
      if (!salvo.ok) throw new Error(salvo.error.message);
    }
    for (const proxima of [
      await adm.enviar(id),
      await (await repositorioDe("Admin")).confirmar(id),
      await notificarComo("Admin", id),
      await (await repositorioDe("Funcionário do Societário")).verificar(id),
    ]) {
      if (!proxima.ok) throw new Error(proxima.error.message);
    }
    await cumprirObrigatorias(id);
    return id;
  }

  it("o aviso da alteração diz o tipo", async () => {
    const id = await alteracaoConfirmada(() => undefined);

    const avisos = await linhas("notificacoes", "ficha_id", id);

    expect(avisos.find((aviso) => aviso.tipo === "formulario_confirmado")?.mensagem).toMatch(
      /^Alteração/,
    );
  });

  const concluirAlteracao = async (id: string) => concluir(id, CNPJS[8], SOCIETARIO, "alteracao");

  it("nasce pré-preenchida com os dados do Cliente e guarda o antes", async () => {
    const id = await alteracaoConfirmada(() => undefined);

    const [ficha] = await linhas("fichas", "id", id);
    const [antes] = await linhas("ficha_dados_do_cliente_antes", "ficha_id", id);
    const passos = await linhas("ficha_passos", "ficha_id", id);

    expect(ficha).toMatchObject({ tipo: "alteracao", cliente_id: clienteId });
    expect(antes.dados).toMatchObject({ empresa: { cnpj: CNPJS[8], regime: "simples_nacional" } });
    expect(passos.map((p) => p.passo)).toEqual(
      expect.arrayContaining(["empresa", "endereco", "socios"]),
    );
  });

  it("a conclusão aplica a mudança, grava um evento por campo com a Ficha e reconfere o antes", async () => {
    const id = await alteracaoConfirmada((passos) => {
      passos.empresa.razaoSocial = ["Cliente Renomeado Ltda"];
      passos.empresa.telefone = "45999990000";
      passos.endereco.cidade = "Foz do Iguaçu";
    });

    const concluida = await concluirAlteracao(id);

    expect(concluida.ok && concluida.value.clienteId).toBe(clienteId);
    const [cliente] = await linhas("clientes", "id", clienteId);
    expect(cliente).toMatchObject({
      empresa: "Cliente Renomeado Ltda",
      telefone: "45999990000",
      cidade: "Foz do Iguaçu",
    });
    const eventos = await linhas(
      "mudancas_de_cadastro",
      "ficha_id",
      id,
      "campo, valor_anterior, valor_novo",
    );
    expect(eventos.map((e) => e.campo).sort()).toEqual(["cidade", "empresa", "telefone"]);
    expect(eventos.find((e) => e.campo === "empresa")).toMatchObject({
      valor_anterior: "Cliente de Teste Ltda",
      valor_novo: "Cliente Renomeado Ltda",
    });
    const [ficha] = await linhas("fichas", "id", id);
    expect(ficha).toMatchObject({ estado: "concluida" });
  });

  it("recusa a conclusão quando o Cliente mudou desde que a Ficha foi aberta", async () => {
    const id = await alteracaoConfirmada((passos) => {
      passos.empresa.nomeFantasia = "Fantasia da Ficha";
    });
    const { error } = await adminDoBanco()
      .from("clientes")
      .update({ porte: "me" })
      .eq("id", clienteId);
    if (error) throw new Error(error.message);

    const concluida = await concluirAlteracao(id);

    expect(!concluida.ok && concluida.error).toBeInstanceOf(ConflictError);
    expect((await linhas("clientes", "id", clienteId))[0].nome_fantasia).not.toBe(
      "Fantasia da Ficha",
    );
  });

  it("o aviso de confirmação diz que é uma alteração", async () => {
    const id = await alteracaoConfirmada(() => undefined);

    const avisos = await linhas("notificacoes", "ficha_id", id);

    expect(avisos.find((aviso) => aviso.tipo === "formulario_confirmado")?.mensagem).toMatch(
      /^Alteração: /,
    );
  });

  it("o sócio de outro Cliente não é sobrescrito pela conclusão", async () => {
    const outroCliente = await criarClienteDeTeste(CNPJS[9], "simples_nacional");
    const socioAlheio = crypto.randomUUID();
    const original = {
      id: socioAlheio,
      cliente_id: outroCliente,
      tipo: "pf",
      nome: "Sócio do Outro Cliente",
      identificacao: "52998224725",
      participacao: 100,
      administrador: true,
    };
    const inserido = await adminDoBanco().from("cliente_socios").insert(original);
    if (inserido.error) throw new Error(inserido.error.message);
    const id = await alteracaoConfirmada(
      (passos) => {
        passos.socios = {
          socios: [{ id: socioAlheio, tipo: "pf", nome: "Invasor", identificacao: "52998224725" }],
        };
      },
      ["empresa", "endereco", "socios"],
    );

    const concluida = await concluirAlteracao(id);

    expect(concluida.ok).toBe(false);
    expect(await linhas("cliente_socios", "id", socioAlheio)).toEqual([
      expect.objectContaining({ cliente_id: outroCliente, nome: "Sócio do Outro Cliente" }),
    ]);
    expect((await linhas("fichas", "id", id))[0]).toMatchObject({ estado: "confirmada" });
  });

  describe("troca de Regime", () => {
    const trocar = async (doCliente: string, cnpj: string, regime: string) => {
      const id = await alteracaoConfirmada(
        (passos) => {
          passos.empresa.regime = regime;
        },
        ["empresa", "endereco"],
        doCliente,
      );
      return { id, concluir: () => concluir(id, cnpj, SOCIETARIO, "alteracao") };
    };

    const doSimples = async (doCliente: string) =>
      (
        await (
          await entrarComoAtor(ator("Funcionário do ADM"))
        )
          .from("cliente_cadastro_operacional_sn")
          .select("cliente_id")
          .eq("cliente_id", doCliente)
      ).data ?? [];

    const nosEnvios = async (doCliente: string) => {
      const { data, error } = await adminDoBanco().rpc("clientes_para_envio_base");
      if (error) throw new Error(error.message);
      return (data as { cliente_id: string }[]).some((linha) => linha.cliente_id === doCliente);
    };

    it("do Simples para o Presumido esconde o cadastro operacional e para os envios, sem apagar nada", async () => {
      const doCliente = await criarClienteDeTeste(CNPJS[10], "simples_nacional");
      const contato = await adminDoBanco().from("cliente_contatos").insert({
        id: crypto.randomUUID(),
        cliente_id: doCliente,
        nome: "Zé",
        telefone: "45999990000",
      });
      if (contato.error) throw new Error(contato.error.message);
      expect(await doSimples(doCliente)).toHaveLength(1);
      expect(await nosEnvios(doCliente)).toBe(true);
      const { id, concluir: concluirTroca } = await trocar(doCliente, CNPJS[10], "lucro_presumido");
      await anexarAlteracaoContratual(id, doCliente);

      const concluida = await concluirTroca();

      expect(concluida.ok).toBe(true);
      const [cliente] = await linhas("clientes", "id", doCliente);
      expect(cliente).toMatchObject({ regime: "lucro_presumido" });
      expect(await doSimples(doCliente)).toEqual([]);
      expect(await nosEnvios(doCliente)).toBe(false);
      expect(await linhas("cliente_cadastro_operacional_sn", "cliente_id", doCliente)).toHaveLength(
        1,
      );
      expect(await linhas("cliente_contatos", "cliente_id", doCliente)).toHaveLength(1);
      const mudancas = await linhas("mudancas_de_cadastro", "ficha_id", id);
      expect(mudancas).toContainEqual(
        expect.objectContaining({
          campo: "regime",
          valor_anterior: "simples_nacional",
          valor_novo: "lucro_presumido",
        }),
      );
    });

    it("do Presumido para o Simples cria o cadastro operacional e volta aos envios", async () => {
      const doCliente = await criarClienteDeTeste(CNPJS[11], "lucro_presumido");
      expect(await linhas("cliente_cadastro_operacional_sn", "cliente_id", doCliente)).toEqual([]);
      const { id, concluir: concluirTroca } = await trocar(
        doCliente,
        CNPJS[11],
        "simples_nacional",
      );
      await anexarAlteracaoContratual(id, doCliente);

      const concluida = await concluirTroca();

      expect(concluida.ok).toBe(true);
      expect(await linhas("cliente_cadastro_operacional_sn", "cliente_id", doCliente)).toEqual([
        expect.objectContaining({ das_status: "pendente", documento_obrigatorio: "negativo" }),
      ]);
      expect(await doSimples(doCliente)).toHaveLength(1);
      expect(await nosEnvios(doCliente)).toBe(true);
    });

    it("sem a alteração contratual anexada a troca é recusada e o Cliente não muda", async () => {
      const doCliente = await criarClienteDeTeste(CNPJS[12], "mei");
      const { concluir: concluirTroca } = await trocar(doCliente, CNPJS[12], "lucro_real");

      const concluida = await concluirTroca();

      expect(!concluida.ok && concluida.error).toBeInstanceOf(ValidationError);
      const [cliente] = await linhas("clientes", "id", doCliente);
      expect(cliente).toMatchObject({ regime: "mei" });
    });

    it("a alteração sem troca de Regime segue sem a alteração contratual", async () => {
      const id = await alteracaoConfirmada(() => undefined);

      expect((await concluirAlteracao(id)).ok).toBe(true);
    });
  });

  describe("baixa e reativação", () => {
    const situacaoDe = async (doCliente: string) => {
      const [cliente] = await linhas("clientes", "id", doCliente);
      const { data, error } = await adminDoBanco().rpc("situacao_do_cliente", {
        p_inicio: cliente.data_inicio_responsabilidade,
        p_fim: cliente.data_fim_responsabilidade,
      });
      if (error) throw new Error(error.message);
      return data as string;
    };

    async function baixaConfirmada(doCliente: string, baixa: Record<string, unknown>) {
      const id = crypto.randomUUID();
      idsCriados.push(id);
      const adm = await repositorioDe("Funcionário do ADM");
      const ficha = Ficha.builder().comId(id).comTipo("baixa").comCriadaPor("qualquer").build();
      if (!ficha.ok) throw new Error(ficha.error.message);
      const criada = await adm.criarDeBaixa(ficha.value, doCliente);
      if (!criada.ok) throw new Error(criada.error.message);
      const salvo = await adm.salvarPasso(id, "baixa", baixa);
      if (!salvo.ok) throw new Error(salvo.error.message);
      for (const proxima of [
        await adm.enviar(id),
        await (await repositorioDe("Admin")).confirmar(id),
        await notificarComo("Admin", id),
        await (await repositorioDe("Funcionário do Societário")).verificar(id),
      ]) {
        if (!proxima.ok) throw new Error(proxima.error.message);
      }
      return id;
    }

    const concluirBaixa = (id: string, cnpj: string) => concluir(id, cnpj, SOCIETARIO, "baixa");
    const MOTIVO = { motivo: "Encerramento da empresa" };

    it("com a data de fim passada o Cliente fica inativo na hora e ganha as providências postergáveis", async () => {
      const doCliente = await criarClienteDeTeste(CNPJS[13], "simples_nacional");
      const id = await baixaConfirmada(doCliente, {
        ...MOTIVO,
        dataDeFim: "2026-01-31",
        escritorioQueAssume: "Contábil Nova",
        contatoNome: "Ana",
        contatoTelefone: "(45) 99999-0001",
      });
      expect(await situacaoDe(doCliente)).toBe("ativo");

      const concluida = await concluirBaixa(id, CNPJS[13]);

      expect(concluida.ok).toBe(true);
      const [cliente] = await linhas("clientes", "id", doCliente);
      expect(cliente).toMatchObject({ data_fim_responsabilidade: "2026-01-31" });
      expect(await situacaoDe(doCliente)).toBe("encerrado");
      const providencias = await linhas("cliente_providencias", "cliente_id", doCliente);
      expect(providencias.map((p) => p.chave).sort()).toEqual([
        "baixa_do_alvara",
        "baixa_na_receita_estadual",
      ]);
      expect((await linhas("fichas", "id", id))[0]).toMatchObject({ estado: "concluida" });
      expect(await linhas("mudancas_de_cadastro", "ficha_id", id)).toContainEqual(
        expect.objectContaining({ campo: "data_de_fim", valor_novo: "2026-01-31" }),
      );
    });

    it("com a data de fim futura o Cliente segue ativo até a data", async () => {
      const doCliente = await criarClienteDeTeste(CNPJS[14], "lucro_real");
      const id = await baixaConfirmada(doCliente, { ...MOTIVO, dataDeFim: "2099-01-31" });

      const concluida = await concluirBaixa(id, CNPJS[14]);

      expect(concluida.ok).toBe(true);
      expect(await situacaoDe(doCliente)).toBe("ativo");
    });

    it("a data de fim que não existe no calendário é recusada com mensagem tratada, sem baixar", async () => {
      const doCliente = await criarClienteDeTeste(CNPJS[22], "simples_nacional");
      const id = await baixaConfirmada(doCliente, { ...MOTIVO, dataDeFim: "2026-02-31" });

      const concluida = await concluirBaixa(id, CNPJS[22]);

      expect(!concluida.ok && concluida.error.message).toMatch(/cadastro do Cliente não aceita/);
      expect(await situacaoDe(doCliente)).toBe("ativo");
      expect((await linhas("fichas", "id", id))[0]).toMatchObject({ estado: "confirmada" });
    });

    it("recusa enviar a baixa sem o motivo e abrir outra para quem já está baixado", async () => {
      const doCliente = await criarClienteDeTeste(CNPJS[15], "mei");
      const adm = await repositorioDe("Funcionário do ADM");
      const id = crypto.randomUUID();
      idsCriados.push(id);
      const ficha = Ficha.builder().comId(id).comTipo("baixa").comCriadaPor("qualquer").build();
      if (!ficha.ok) throw new Error(ficha.error.message);
      expect((await adm.criarDeBaixa(ficha.value, doCliente)).ok).toBe(true);
      expect((await adm.salvarPasso(id, "baixa", { dataDeFim: "2026-01-31" })).ok).toBe(true);

      const semMotivo = await adm.enviar(id);
      const duplicada = Ficha.builder()
        .comId(crypto.randomUUID())
        .comTipo("baixa")
        .comCriadaPor("qualquer")
        .build();
      if (!duplicada.ok) throw new Error(duplicada.error.message);
      const segunda = await adm.criarDeBaixa(duplicada.value, doCliente);

      expect(semMotivo.ok).toBe(false);
      expect(segunda.ok).toBe(false);
    });

    it("a reativação limpa a data de fim e o Responsável não volta", async () => {
      const doCliente = await criarClienteDeTeste(CNPJS[16], "lucro_presumido");
      const responsavel = await adminDoBanco()
        .from("cliente_responsaveis")
        .insert({
          cliente_id: doCliente,
          setor: "administrativo",
          responsavel_id: await idDe("Funcionário do ADM"),
        });
      if (responsavel.error) throw new Error(responsavel.error.message);
      const baixa = await baixaConfirmada(doCliente, { ...MOTIVO, dataDeFim: "2026-01-31" });
      expect((await concluirBaixa(baixa, CNPJS[16])).ok).toBe(true);
      expect(await situacaoDe(doCliente)).toBe("encerrado");

      const reativacao = await alteracaoConfirmada(
        (passos) => {
          expect(passos.empresa.dataDeFim).toBe("2026-01-31");
          passos.empresa.dataDeFim = "";
        },
        ["empresa", "endereco"],
        doCliente,
      );
      const concluida = await concluir(reativacao, CNPJS[16], SOCIETARIO, "alteracao");

      expect(concluida.ok).toBe(true);
      expect(await situacaoDe(doCliente)).toBe("ativo");
      expect(await linhas("cliente_responsaveis", "cliente_id", doCliente)).toEqual([]);
      expect(await linhas("mudancas_de_cadastro", "ficha_id", reativacao)).toContainEqual(
        expect.objectContaining({ campo: "data_de_fim", valor_novo: null }),
      );
    });

    it("cancelar uma baixa futura limpa a data e mantém o Responsável", async () => {
      const doCliente = await criarClienteDeTeste(CNPJS[17], "lucro_presumido");
      const responsavel = await adminDoBanco()
        .from("cliente_responsaveis")
        .insert({
          cliente_id: doCliente,
          setor: "administrativo",
          responsavel_id: await idDe("Funcionário do ADM"),
        });
      if (responsavel.error) throw new Error(responsavel.error.message);
      const baixa = await baixaConfirmada(doCliente, { ...MOTIVO, dataDeFim: "2099-01-31" });
      expect((await concluirBaixa(baixa, CNPJS[17])).ok).toBe(true);

      const cancelamento = await alteracaoConfirmada(
        (passos) => {
          passos.empresa.dataDeFim = "";
        },
        ["empresa", "endereco"],
        doCliente,
      );
      const concluida = await concluir(cancelamento, CNPJS[17], SOCIETARIO, "alteracao");

      expect(concluida.ok).toBe(true);
      const [cliente] = await linhas("clientes", "id", doCliente);
      expect(cliente).toMatchObject({ data_fim_responsabilidade: null });
      expect(await linhas("cliente_responsaveis", "cliente_id", doCliente)).toHaveLength(1);
    });

    it("a alteração não põe uma data de fim: a baixa tem Ficha própria", async () => {
      const doCliente = await criarClienteDeTeste(CNPJS[18], "mei");
      const id = await alteracaoConfirmada(
        (passos) => {
          passos.empresa.dataDeFim = "2026-01-31";
        },
        ["empresa", "endereco"],
        doCliente,
      );

      const concluida = await concluir(id, CNPJS[18], SOCIETARIO, "alteracao");

      expect(concluida.ok).toBe(false);
      const [cliente] = await linhas("clientes", "id", doCliente);
      expect(cliente).toMatchObject({ data_fim_responsabilidade: null });
    });

    it("a alteração que perdeu a chave do fim (passo salvo por quem não a conhece) mantém a baixa", async () => {
      const doCliente = await criarClienteDeTeste(CNPJS[19], "mei");
      const baixa = await baixaConfirmada(doCliente, { ...MOTIVO, dataDeFim: "2026-01-31" });
      expect((await concluirBaixa(baixa, CNPJS[19])).ok).toBe(true);
      const id = await alteracaoConfirmada(
        (passos) => {
          delete passos.empresa.dataDeFim;
          passos.empresa.telefone = "45999990000";
        },
        ["empresa", "endereco"],
        doCliente,
      );

      const concluida = await concluir(id, CNPJS[19], SOCIETARIO, "alteracao");

      expect(concluida.ok).toBe(true);
      const [cliente] = await linhas("clientes", "id", doCliente);
      expect(cliente).toMatchObject({ data_fim_responsabilidade: "2026-01-31" });
    });

    it("abrir a alteração para reativar já limpa o fim no formulário, e só vale para Cliente baixado", async () => {
      const baixado = await criarClienteDeTeste(CNPJS[20], "mei");
      const baixa = await baixaConfirmada(baixado, { ...MOTIVO, dataDeFim: "2026-01-31" });
      expect((await concluirBaixa(baixa, CNPJS[20])).ok).toBe(true);
      const ativo = await criarClienteDeTeste(CNPJS[21], "mei");
      const adm = await repositorioDe("Funcionário do ADM");
      const nova = (doCliente: string, reativar: boolean) => {
        const id = crypto.randomUUID();
        idsCriados.push(id);
        const ficha = Ficha.builder()
          .comId(id)
          .comTipo("alteracao")
          .comCriadaPor("qualquer")
          .build();
        if (!ficha.ok) throw new Error(ficha.error.message);
        return { id, criada: adm.criarDeAlteracao(ficha.value, doCliente, reativar) };
      };

      const reativacao = nova(baixado, true);
      const semBaixa = nova(ativo, true);

      expect((await reativacao.criada).ok).toBe(true);
      expect((await semBaixa.criada).ok).toBe(false);
      const [passo] = (await linhas("ficha_passos", "ficha_id", reativacao.id)).filter(
        (linha) => linha.passo === "empresa",
      );
      expect(passo.dados).toMatchObject({ dataDeFim: "" });
      const segunda = nova(baixado, true);
      expect((await segunda.criada).ok).toBe(false);
      expect(await linhas("fichas", "id", segunda.id)).toEqual([]);
    });
  });

  it("a edição direta dos dados da Ficha é recusada e a sem mudança segue aceita", async () => {
    const adm = await entrarComoAtor(ator("Funcionário do ADM"));
    const lido = {
      p_lido_empresa: "Cliente Renomeado Ltda",
      p_lido_cnpj: CNPJS[8],
      p_lido_email: null,
    };

    const mudando = await adm.rpc("editar_dados_do_cliente", {
      p_cliente_id: clienteId,
      p_empresa: "Outro Nome",
      p_cnpj: CNPJS[8],
      p_email: null,
      ...lido,
    });
    const igual = await adm.rpc("editar_dados_do_cliente", {
      p_cliente_id: clienteId,
      p_empresa: "Cliente Renomeado Ltda",
      p_cnpj: CNPJS[8],
      p_email: null,
      ...lido,
    });

    expect(mudando.error?.code).toBe("55000");
    expect(igual.error).toBeNull();
  });
});
