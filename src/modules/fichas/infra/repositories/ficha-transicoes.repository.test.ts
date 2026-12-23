import { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import { NotificadorDeFichaGateway } from "@/modules/fichas/infra/gateways/notificador-de-ficha.gateway";
import { SupabaseDocumentoDaFichaRepository } from "@/modules/fichas/infra/repositories/documento-da-ficha.repository";
import { SupabaseFichaRepository } from "@/modules/fichas/infra/repositories/ficha.repository";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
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
import { FICHA_CONFIRMAVEL } from "../../../../../test-support/fichas-falsas";

const ator = (nome: string): CasoDaFicha => {
  const caso = CASOS_DA_FICHA.find((item) => item.nome === nome);
  if (!caso) throw new Error(`Caso desconhecido: ${nome}`);
  return caso;
};

const repositorioDe = async (nome: string) =>
  new SupabaseFichaRepository(await entrarComoAtor(ator(nome)));

const notificarComo = async (nome: string, fichaId: string) =>
  new NotificadorDeFichaGateway(await entrarComoAtor(ator(nome))).notificar(fichaId);

const idsCriados: string[] = [];

async function fichaPronta(autor = "Funcionário do ADM", enviar = true) {
  const id = crypto.randomUUID();
  idsCriados.push(id);
  const repositorio = await repositorioDe(autor);
  const ficha = Ficha.builder().comId(id).comTipo("abertura").comCriadaPor("qualquer").build();
  if (!ficha.ok) throw new Error(ficha.error.message);
  const passos = [
    await repositorio.criar(ficha.value),
    ...(await Promise.all(
      Object.entries(FICHA_CONFIRMAVEL).map(([passo, dados]) =>
        repositorio.salvarPasso(id, passo, dados),
      ),
    )),
    ...(enviar ? [await repositorio.enviar(id)] : []),
  ];
  const falha = passos.find((resultado) => !resultado.ok);
  if (falha && !falha.ok) throw new Error(falha.error.message);
  return id;
}

const estadoDe = async (id: string) =>
  (await adminDoBanco().from("fichas").select("estado").eq("id", id).single()).data?.estado;

const idDoLider = async (fichaId: string, setor: string) => {
  const lideres = await (await repositorioDe("Admin")).delegaveis(fichaId);
  if (!lideres.ok) throw new Error(lideres.error.message);
  return lideres.value.find((lider) => lider.setor === setor)?.id;
};

beforeAll(async () => {
  await prepararAtores(CASOS_DA_FICHA);
});

afterAll(async () => {
  const admin = adminDoBanco();
  await admin.from("fichas").delete().in("id", idsCriados);
  await admin.from("registros_auditoria").delete().in("alvo", idsCriados);
  await removerAtores(CASOS_DA_FICHA);
});

describe("confirmar", () => {
  it("o ADM envia, o Admin confirma e a Ficha vira propenso cliente", async () => {
    const id = await fichaPronta();
    expect(await estadoDe(id)).toBe("aguardando_confirmacao");

    const confirmada = await (await repositorioDe("Admin")).confirmar(id);

    expect(confirmada.ok).toBe(true);
    expect(await estadoDe(id)).toBe("confirmada");
  });

  it("a Ficha que o Admin preencheu nasce confirmada", async () => {
    const id = await fichaPronta("Admin", false);

    const confirmada = await (await repositorioDe("Admin")).confirmar(id);

    expect(confirmada.ok).toBe(true);
    expect(await estadoDe(id)).toBe("confirmada");
  });

  it("o banco recusa sem a atividade principal e sem sócio", async () => {
    const id = await fichaPronta("Funcionário do ADM", false);
    const adm = await repositorioDe("Funcionário do ADM");
    await adm.salvarPasso(id, "socios", { socios: [] });
    await adm.enviar(id);

    const confirmada = await (await repositorioDe("Admin")).confirmar(id);

    expect(!confirmada.ok && confirmada.error).toBeInstanceOf(ValidationError);
    expect(await estadoDe(id)).toBe("aguardando_confirmacao");
  });

  it.each(["Líder do ADM", "Líder do Societário", "Funcionário do Societário"])(
    "%s sem delegação não confirma",
    async (nome) => {
      const id = await fichaPronta();

      const confirmada = await (await repositorioDe(nome)).confirmar(id);

      expect(!confirmada.ok && confirmada.error).toBeInstanceOf(ForbiddenError);
    },
  );

  it("o Setor de fora não lê nem confirma o propenso cliente", async () => {
    const id = await fichaPronta();
    await (await repositorioDe("Admin")).confirmar(id);

    for (const nome of ["Líder do SN", "Líder do RH", "Líder da Recepção"]) {
      const repositorio = await repositorioDe(nome);
      const lida = await repositorio.buscarPorId(id);
      const devolvida = await repositorio.devolver(id, "motivo");
      expect(lida.ok && lida.value).toBeNull();
      expect(!devolvida.ok && devolvida.error).toBeInstanceOf(ForbiddenError);
    }
  });
});

describe("delegação", () => {
  it("o delegado confirma só a Ficha delegada, e os dois nomes ficam registrados", async () => {
    const delegada = await fichaPronta();
    const outra = await fichaPronta();
    const liderId = await idDoLider(delegada, "societario");
    const admin = await repositorioDe("Admin");
    expect((await admin.delegar(delegada, liderId!)).ok).toBe(true);
    const lider = await repositorioDe("Líder do Societário");

    const naOutra = await lider.confirmar(outra);
    const naDelegada = await lider.confirmar(delegada);

    expect(!naOutra.ok && naOutra.error).toBeInstanceOf(ForbiddenError);
    expect(naDelegada.ok).toBe(true);
    const linha = await admin.linhaDoTempo(delegada);
    const eventos = linha.ok ? linha.value : [];
    const delegacao = eventos.find((evento) => evento.evento === "delegada");
    const confirmacao = eventos.find((evento) => evento.evento === "confirmada");
    expect(delegacao?.envolvidoNome).toBe(confirmacao?.atorNome);
    expect(confirmacao?.envolvidoNome).toBe(delegacao?.atorNome);
    const auditoria = await adminDoBanco()
      .from("registros_auditoria")
      .select("acao, ator, envolvido")
      .eq("alvo", delegada)
      .in("acao", ["ficha.delegada", "ficha.confirmada"]);
    const porAcao = Object.fromEntries(auditoria.data!.map((linha) => [linha.acao, linha]));
    expect(porAcao["ficha.delegada"].envolvido).toBe(liderId);
    expect(porAcao["ficha.confirmada"].envolvido).toBe(porAcao["ficha.delegada"].ator);
  });

  it("quem preencheu não aparece entre os delegáveis nem recebe a delegação", async () => {
    const id = await fichaPronta("Líder do ADM");
    const admin = await repositorioDe("Admin");
    const lideres = await admin.delegaveis(id);
    const doAdm = (await adminDoBanco().from("fichas").select("criada_por").eq("id", id).single())
      .data!.criada_por as string;

    const delegada = await admin.delegar(id, doAdm);

    expect(lideres.ok && lideres.value.map((lider) => lider.id)).not.toContain(doAdm);
    expect(!delegada.ok && delegada.error).toBeInstanceOf(ValidationError);
  });

  it("revogada a delegação, o antigo delegado não confirma", async () => {
    const id = await fichaPronta();
    const admin = await repositorioDe("Admin");
    await admin.delegar(id, (await idDoLider(id, "societario"))!);

    expect((await admin.revogarDelegacao(id)).ok).toBe(true);
    const confirmada = await (await repositorioDe("Líder do Societário")).confirmar(id);

    expect(!confirmada.ok && confirmada.error).toBeInstanceOf(ForbiddenError);
  });

  it("só o Admin delega, e nada depois de confirmada", async () => {
    const id = await fichaPronta();
    const liderId = (await idDoLider(id, "societario"))!;

    const doAdm = await (await repositorioDe("Líder do ADM")).delegar(id, liderId);
    const admin = await repositorioDe("Admin");
    await admin.confirmar(id);
    const tardia = await admin.delegar(id, liderId);

    expect(!doAdm.ok && doAdm.error).toBeInstanceOf(ForbiddenError);
    expect(!tardia.ok && tardia.error).toBeInstanceOf(ConflictError);
  });
});

describe("devolver", () => {
  it("o documento de uma Ficha já confirmada não se apaga, mesmo devolvida", async () => {
    const id = await fichaPronta("Funcionário do ADM", false);
    const adm = await repositorioDe("Funcionário do ADM");
    const documentos = new SupabaseDocumentoDaFichaRepository(
      await entrarComoAtor(ator("Funcionário do ADM")),
    );
    const documentoId = crypto.randomUUID();
    await documentos.registrar({
      id: documentoId,
      fichaId: id,
      categoria: "outros",
      socioRef: null,
      rotulo: "Procuração",
      caminho: `${id}/${documentoId}.pdf`,
      nomeDoArquivo: "p.pdf",
      tipoMime: "application/pdf",
      tamanhoEmBytes: 10,
    });
    await adm.enviar(id);
    await (await repositorioDe("Admin")).confirmar(id);
    await (await repositorioDe("Funcionário do Societário")).devolver(id, "Rever.");

    const removido = await documentos.remover(documentoId);

    expect(!removido.ok && removido.error).toBeInstanceOf(ConflictError);
  });

  it("avisa o ADM da devolução, e o Admin só quando ela vem do Societário", async () => {
    const avisados = async (fichaId: string) => {
      const { data } = await adminDoBanco()
        .from("notificacoes")
        .select("perfis!inner(papel)")
        .eq("ficha_id", fichaId)
        .eq("perfis.papel", "admin");
      return data?.length ?? 0;
    };
    const peloAdmin = await fichaPronta();
    const peloSocietario = await fichaPronta();
    await (await repositorioDe("Admin")).confirmar(peloSocietario);

    await (await repositorioDe("Admin")).devolver(peloAdmin, "Rever.");
    await (await repositorioDe("Funcionário do Societário")).devolver(peloSocietario, "Rever.");
    await notificarComo("Admin", peloAdmin);
    await notificarComo("Funcionário do Societário", peloSocietario);

    expect(await avisados(peloAdmin)).toBe(0);
    expect(await avisados(peloSocietario)).toBeGreaterThan(0);
  });

  it("o Societário devolve a confirmada, o ADM corrige e reenvia", async () => {
    const id = await fichaPronta();
    await (await repositorioDe("Admin")).confirmar(id);
    const societario = await repositorioDe("Funcionário do Societário");

    const devolvida = await societario.devolver(id, "  CNAE errado.  ");

    expect(devolvida.ok).toBe(true);
    const linha = await societario.linhaDoTempo(id);
    expect(linha.ok && linha.value.at(-1)).toMatchObject({
      evento: "devolvida",
      motivo: "CNAE errado.",
    });
    const adm = await repositorioDe("Funcionário do ADM");
    expect((await adm.salvarPasso(id, "endereco", {})).ok).toBe(true);
    expect((await adm.enviar(id)).ok).toBe(true);
    expect(await estadoDe(id)).toBe("aguardando_confirmacao");
  });

  it("a devolução avisa o ADM no sino com o motivo, e não o Admin que devolveu", async () => {
    const id = await fichaPronta();

    await (await repositorioDe("Admin")).devolver(id, "Falta o telefone.");
    await notificarComo("Admin", id);

    const banco = adminDoBanco();
    const { data: avisos } = await banco
      .from("notificacoes")
      .select("destinatario_id, tipo, mensagem")
      .eq("ficha_id", id)
      .eq("tipo", "formulario_devolvido");
    const { data: perfis } = await banco
      .from("perfis")
      .select("setor, papel")
      .in(
        "id",
        (avisos ?? []).map((aviso) => aviso.destinatario_id),
      );

    expect(avisos?.length).toBeGreaterThan(0);
    expect(avisos?.[0]).toMatchObject({
      tipo: "formulario_devolvido",
      mensagem: expect.stringContaining("Motivo: Falta o telefone."),
    });
    expect(new Set(perfis?.map((perfil) => perfil.setor))).toEqual(new Set(["administrativo"]));
    expect(perfis?.map((perfil) => perfil.papel)).not.toContain("admin");
  });

  it("sem motivo o banco recusa", async () => {
    const id = await fichaPronta();

    const devolvida = await (await repositorioDe("Admin")).devolver(id, "   ");

    expect(!devolvida.ok && devolvida.error).toBeInstanceOf(ValidationError);
  });

  it("a confirmada só o Societário edita", async () => {
    const id = await fichaPronta();
    await (await repositorioDe("Admin")).confirmar(id);

    const societario = await repositorioDe("Funcionário do Societário");
    const doAdm = await (await repositorioDe("Líder do ADM")).salvarPasso(id, "endereco", {});
    const antesDeVerificar = await societario.salvarPasso(id, "endereco", { cidade: "Santos" });
    expect((await societario.verificar(id)).ok).toBe(true);
    const doSocietario = await societario.salvarPasso(id, "endereco", { cidade: "Santos" });

    expect(!antesDeVerificar.ok && antesDeVerificar.error).toBeInstanceOf(ConflictError);
    expect(!doAdm.ok && doAdm.error).toBeInstanceOf(ConflictError);
    expect(doSocietario.ok).toBe(true);
  });
});
