import { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import { SupabaseFichaRepository } from "@/modules/fichas/infra/repositories/ficha.repository";
import { SupabaseProvidenciaRepository } from "@/modules/fichas/infra/repositories/providencia.repository";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ValidationError } from "@/shared/errors/validation.error";

import {
  adminDoBanco,
  entrarComoAtor,
  prepararAtores,
  removerAtores,
} from "../../../../../test-support/atores-de-acesso";
import {
  CASOS_DA_FICHA,
  type CasoDaFicha,
} from "../../../../../test-support/casos-de-acesso-da-ficha";
import { CATALOGO_INICIAL_DE_PROVIDENCIAS } from "../../../../../test-support/catalogo-de-providencias-inicial";
import {
  criarClienteDeTeste,
  removerClientesDeTeste,
} from "../../../../../test-support/clientes-de-teste";

const CNPJ_DO_CLIENTE = "42600007000135";

const ator = (nome: string): CasoDaFicha => {
  const caso = CASOS_DA_FICHA.find((item) => item.nome === nome);
  if (!caso) throw new Error(`Caso desconhecido: ${nome}`);
  return caso;
};

const providenciasDe = async (nome: string) =>
  new SupabaseProvidenciaRepository(await entrarComoAtor(ator(nome)));

const idsCriados: string[] = [];
let clienteId: string;

const marca = {
  chave: "codigo_no_sistema_contabil",
  estado: "feito",
  data: "2026-12-15",
  observacao: "lançado",
  valor: "9876",
  setorDoAcesso: null,
  responsavel: null,
};

async function novaFicha(verificada = true) {
  const id = crypto.randomUUID();
  idsCriados.push(id);
  const ficha = Ficha.builder().comId(id).comTipo("abertura").comCriadaPor("qualquer").build();
  if (!ficha.ok) throw new Error(ficha.error.message);
  const criada = await new SupabaseFichaRepository(
    await entrarComoAtor(ator("Funcionário do ADM")),
  ).criar(ficha.value);
  if (!criada.ok) throw new Error(criada.error.message);
  const { error } = await adminDoBanco()
    .from("fichas")
    .update({ estado: "confirmada", verificada_em: verificada ? new Date().toISOString() : null })
    .eq("id", id);
  if (error) throw new Error(error.message);
  return id;
}

beforeAll(async () => {
  await removerClientesDeTeste([CNPJ_DO_CLIENTE]);
  await prepararAtores(CASOS_DA_FICHA);
  clienteId = await criarClienteDeTeste(CNPJ_DO_CLIENTE, "simples_nacional");
  const { error } = await adminDoBanco()
    .from("cliente_providencias")
    .insert([
      {
        cliente_id: clienteId,
        chave: "vinculo_com_a_prefeitura",
        nome: "Vínculo com a prefeitura",
        estado: "a_fazer",
        valor_tipo: "protocolo",
        acesso_a_portal: true,
      },
      {
        cliente_id: clienteId,
        chave: "protocolo_da_abertura",
        nome: "Protocolo da abertura",
        estado: "a_fazer",
        valor_tipo: "protocolo",
        acesso_a_portal: false,
      },
      {
        cliente_id: clienteId,
        chave: "bombeiros",
        nome: "Bombeiros",
        estado: "a_fazer",
        valor_tipo: null,
        acesso_a_portal: false,
      },
    ]);
  if (error) throw new Error(error.message);
});

afterAll(async () => {
  const admin = adminDoBanco();
  await removerClientesDeTeste([CNPJ_DO_CLIENTE]);
  await admin.from("fichas").delete().in("id", idsCriados);
  await admin.from("registros_auditoria").delete().in("alvo", idsCriados);
  await removerAtores(CASOS_DA_FICHA);
});

describe("catálogo e cópia na Ficha", () => {
  it("o catálogo do banco é o do kernel (paridade)", async () => {
    const { data, error } = await adminDoBanco()
      .from("catalogo_de_providencias")
      .select("*")
      .order("ordem");
    if (error) throw new Error(error.message);

    expect(
      data.map((linha) => ({
        chave: linha.chave,
        nome: linha.nome,
        tipos: linha.tipos,
        regimes: linha.regimes,
        obrigatoria: linha.obrigatoria,
        valor: linha.valor,
        documento: linha.documento,
        prazoDias: linha.prazo_dias,
        prazoBase: linha.prazo_base,
        acessoAPortal: linha.acesso_a_portal,
        ordem: linha.ordem,
      })),
    ).toEqual(CATALOGO_INICIAL_DE_PROVIDENCIAS);
  });

  it("a Ficha nasce com a cópia do catálogo e não muda se o catálogo muda depois", async () => {
    const id = await novaFicha();
    const lida = await (await providenciasDe("Funcionário do Societário")).lerDaFicha(id);
    expect(lida.ok && lida.value.catalogo).toEqual(CATALOGO_INICIAL_DE_PROVIDENCIAS);

    const admin = adminDoBanco();
    await admin.from("catalogo_de_providencias").update({ nome: "Mudou" }).eq("chave", "bombeiros");
    try {
      const depois = await (await providenciasDe("Funcionário do Societário")).lerDaFicha(id);
      expect(depois.ok && depois.value.catalogo.find((m) => m.chave === "bombeiros")?.nome).toBe(
        "Bombeiros",
      );
    } finally {
      await admin
        .from("catalogo_de_providencias")
        .update({ nome: "Bombeiros" })
        .eq("chave", "bombeiros");
    }
  });
});

describe("marcar na Ficha", () => {
  it("o Societário marca e a marca volta na leitura, auditada", async () => {
    const id = await novaFicha();
    const societario = await providenciasDe("Funcionário do Societário");

    const marcada = await societario.marcarNaFicha(id, marca);
    const lida = await societario.lerDaFicha(id);

    expect(marcada.ok).toBe(true);
    expect(lida.ok && lida.value.registros).toEqual([
      expect.objectContaining({
        chave: marca.chave,
        estado: "feito",
        data: "2026-12-15",
        observacao: "lançado",
        valor: "9876",
      }),
    ]);
    const { data } = await adminDoBanco()
      .from("registros_auditoria")
      .select("acao")
      .eq("alvo", id)
      .eq("acao", "ficha.providencia_marcada");
    expect(data).toHaveLength(1);
  });

  it("marcar de novo troca a marca em vez de duplicar", async () => {
    const id = await novaFicha();
    const societario = await providenciasDe("Líder do Societário");

    await societario.marcarNaFicha(id, marca);
    await societario.marcarNaFicha(id, { ...marca, estado: "nao_se_aplica", valor: null });
    const lida = await societario.lerDaFicha(id);

    expect(lida.ok && lida.value.registros).toHaveLength(1);
    expect(lida.ok && lida.value.registros[0].estado).toBe("nao_se_aplica");
  });

  it.each(["Admin", "Líder do ADM", "Funcionário do ADM", "Líder do SN", "Líder da Recepção"])(
    "%s não marca",
    async (nome) => {
      const id = await novaFicha();

      const marcada = await (await providenciasDe(nome)).marcarNaFicha(id, marca);

      expect(!marcada.ok && marcada.error).toBeInstanceOf(ForbiddenError);
    },
  );

  it.each([
    ["Funcionário do Societário", 1],
    ["Admin", 0],
    ["Líder do ADM", 0],
    ["Funcionário do ADM", 0],
  ])("%s lê %i marca(s) da Ficha: só o Societário as vê", async (nome, visiveis) => {
    const id = await novaFicha();
    await (await providenciasDe("Funcionário do Societário")).marcarNaFicha(id, marca);

    const lida = await (await providenciasDe(nome)).lerDaFicha(id);

    expect(lida.ok && lida.value.registros).toHaveLength(visiveis);
  });

  it("quem não lê a Ficha não lê as providências", async () => {
    const id = await novaFicha();

    const lida = await (await providenciasDe("Líder do SN")).lerDaFicha(id);

    expect(!lida.ok && lida.error).toBeInstanceOf(NotFoundError);
  });

  it.each([
    ["providência fora da cópia", { chave: "inventada" }, NotFoundError],
    ["estado fora da lista", { estado: "quase" }, ValidationError],
    ["valor numa providência sem valor", { chave: "bombeiros" }, ValidationError],
    ["Setor fora do acesso a portal", { setorDoAcesso: "rh" }, ValidationError],
  ])("recusa %s", async (_caso, parcial, erro) => {
    const id = await novaFicha();

    const marcada = await (
      await providenciasDe("Funcionário do Societário")
    ).marcarNaFicha(id, { ...marca, ...parcial });

    expect(!marcada.ok && marcada.error).toBeInstanceOf(erro);
  });

  it("guarda protocolo, data e Setor no acesso a portal", async () => {
    const id = await novaFicha();
    const societario = await providenciasDe("Funcionário do Societário");

    const marcada = await societario.marcarNaFicha(id, {
      chave: "vinculo_com_a_prefeitura",
      estado: "feito",
      data: "2026-12-14",
      observacao: null,
      valor: "PROT-77",
      setorDoAcesso: "simples_nacional",
      responsavel: null,
    });
    const lida = await societario.lerDaFicha(id);

    expect(marcada.ok).toBe(true);
    expect(lida.ok && lida.value.registros[0]).toMatchObject({
      valor: "PROT-77",
      setorDoAcesso: "simples_nacional",
      responsavel: null,
    });
  });

  it("Ficha concluída não aceita marca", async () => {
    const id = await novaFicha();
    await adminDoBanco().from("fichas").update({ estado: "concluida" }).eq("id", id);

    const marcada = await (
      await providenciasDe("Funcionário do Societário")
    ).marcarNaFicha(id, marca);

    expect(!marcada.ok && marcada.error).toBeInstanceOf(ConflictError);
  });

  it("a tabela não aceita escrita direta nem do Societário", async () => {
    const id = await novaFicha();
    const supabase = await entrarComoAtor(ator("Funcionário do Societário"));

    const { error } = await supabase
      .from("ficha_providencias")
      .insert({ ficha_id: id, chave: "bombeiros", estado: "feito", marcado_por: id });

    expect(error?.code).toBe("42501");
  });
});

describe("providências do Cliente", () => {
  it("só o protocolo da abertura vai para o Cliente; o da prefeitura fica na providência", async () => {
    const societario = await providenciasDe("Funcionário do Societário");
    const protocoloDoCliente = async () => {
      const { data } = await adminDoBanco()
        .from("clientes")
        .select("protocolo")
        .eq("id", clienteId)
        .single();
      return data?.protocolo;
    };
    const comum = { estado: "feito", data: "2026-12-15", observacao: null, responsavel: null };

    const daAbertura = await societario.marcarNoCliente(clienteId, {
      ...comum,
      chave: "protocolo_da_abertura",
      valor: "PROT-CLI-1",
      setorDoAcesso: null,
    });
    expect(daAbertura.ok).toBe(true);
    expect(await protocoloDoCliente()).toBe("PROT-CLI-1");

    const daPrefeitura = await societario.marcarNoCliente(clienteId, {
      ...comum,
      chave: "vinculo_com_a_prefeitura",
      valor: "PREF-9",
      setorDoAcesso: "simples_nacional",
    });
    expect(daPrefeitura.ok).toBe(true);
    expect(await protocoloDoCliente()).toBe("PROT-CLI-1");
  });

  it("guarda o responsável informado", async () => {
    const societario = await providenciasDe("Funcionário do Societário");

    const marcada = await societario.marcarNoCliente(clienteId, {
      chave: "bombeiros",
      estado: "a_fazer",
      data: null,
      observacao: null,
      valor: null,
      setorDoAcesso: null,
      responsavel: "Marina",
    });

    expect(marcada.ok).toBe(true);
    const lida = await societario.listarDoCliente(clienteId);
    expect(lida.ok && lida.value.find((item) => item.chave === "bombeiros")?.responsavel).toBe(
      "Marina",
    );
  });

  it("o Societário lê as providências do Cliente", async () => {
    const lida = await (
      await providenciasDe("Funcionário do Societário")
    ).listarDoCliente(clienteId);

    expect(lida.ok && lida.value.map((item) => item.chave)).toEqual(
      expect.arrayContaining(["bombeiros", "vinculo_com_a_prefeitura"]),
    );
  });

  it.each(["Admin", "Líder do ADM"])("%s não lê as providências do Cliente", async (nome) => {
    const lida = await (await providenciasDe(nome)).listarDoCliente(clienteId);

    expect(lida.ok && lida.value).toEqual([]);
  });

  it("Setor sem acesso à Ficha não lê as providências do Cliente", async () => {
    const lida = await (await providenciasDe("Líder do SN")).listarDoCliente(clienteId);

    expect(lida.ok && lida.value).toEqual([]);
  });

  it.each(["Admin", "Líder do ADM"])("%s não marca no Cliente", async (nome) => {
    const marcada = await (
      await providenciasDe(nome)
    ).marcarNoCliente(clienteId, { ...marca, chave: "bombeiros", valor: null });

    expect(!marcada.ok && marcada.error).toBeInstanceOf(ForbiddenError);
  });

  it("recusa valor em providência sem valor e providência que o Cliente não tem", async () => {
    const societario = await providenciasDe("Funcionário do Societário");

    const comValor = await societario.marcarNoCliente(clienteId, {
      ...marca,
      chave: "bombeiros",
    });
    const inexistente = await societario.marcarNoCliente(clienteId, {
      ...marca,
      chave: "nao_existe",
    });

    expect(!comValor.ok && comValor.error).toBeInstanceOf(ValidationError);
    expect(!inexistente.ok && inexistente.error).toBeInstanceOf(NotFoundError);
  });
});

describe("antes da verificação do Societário", () => {
  it("o banco não aceita providência marcada", async () => {
    const id = await novaFicha(false);

    const marcada = await (
      await providenciasDe("Funcionário do Societário")
    ).marcarNaFicha(id, marca);

    expect(!marcada.ok && marcada.error).toBeInstanceOf(ConflictError);
  });
});

describe("credenciais (ADR 0024)", () => {
  it("nenhuma tabela de providência tem coluna de usuário, senha ou credencial", async () => {
    const id = await novaFicha();
    await (await providenciasDe("Funcionário do Societário")).marcarNaFicha(id, marca);
    const admin = adminDoBanco();

    const linhas = await Promise.all([
      admin.from("catalogo_de_providencias").select("*").limit(1).single(),
      admin.from("ficha_providencias").select("*").eq("ficha_id", id).single(),
      admin.from("cliente_providencias").select("*").eq("cliente_id", clienteId).limit(1).single(),
    ]);

    const colunas = linhas.flatMap(({ data, error }) => {
      if (error) throw new Error(error.message);
      return Object.keys(data);
    });
    expect(colunas.length).toBeGreaterThan(20);
    expect(
      colunas.filter((nome) => /senha|password|usuario|login|credencial|token/i.test(nome)),
    ).toEqual([]);
  });
});
