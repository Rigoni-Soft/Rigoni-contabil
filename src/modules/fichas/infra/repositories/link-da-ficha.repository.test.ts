import { createClient } from "@supabase/supabase-js";

import { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import { SupabaseFichaRepository } from "@/modules/fichas/infra/repositories/ficha.repository";
import { SupabaseLinkDaFichaRepository } from "@/modules/fichas/infra/repositories/link-da-ficha.repository";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { gerarToken, hashDoToken } from "@/shared/kernel/token-do-link";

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

const ator = (nome: string): CasoDaFicha => {
  const caso = CASOS_DA_FICHA.find((item) => item.nome === nome);
  if (!caso) throw new Error(`Caso desconhecido: ${nome}`);
  return caso;
};

const linksDe = async (nome: string) =>
  new SupabaseLinkDaFichaRepository(await entrarComoAtor(ator(nome)));

const fichaId = crypto.randomUUID();
let hash: string;

const gravados = async () =>
  (
    await adminDoBanco()
      .from("ficha_links")
      .select("token_hash, revogado_em, expira_em")
      .eq("ficha_id", fichaId)
      .order("gerado_em")
  ).data ?? [];

beforeAll(async () => {
  await prepararAtores(CASOS_DA_FICHA);
  const fichas = new SupabaseFichaRepository(await entrarComoAtor(ator("Líder do ADM")));
  const ficha = Ficha.builder().comId(fichaId).comTipo("abertura").comCriadaPor("q").build();
  if (!ficha.ok) throw ficha.error;
  const criada = await fichas.criar(ficha.value);
  if (!criada.ok) throw criada.error;
  hash = await hashDoToken(gerarToken());
});

afterAll(async () => {
  const admin = adminDoBanco();
  await admin.from("fichas").delete().eq("id", fichaId);
  await admin.from("registros_auditoria").delete().eq("alvo", fichaId);
  await removerAtores(CASOS_DA_FICHA);
});

describe("link do prospect no banco", () => {
  it("guarda o hash e a semente, nunca o token, mantém um ativo e audita quem gerou", async () => {
    const adm = await linksDe("Líder do ADM");

    expect((await adm.gerar(fichaId, await hashDoToken(gerarToken()), "semente-1")).ok).toBe(true);
    expect((await adm.gerar(fichaId, hash, "semente-2")).ok).toBe(true);

    const linhas = await gravados();
    expect(linhas.map((linha) => linha.revogado_em !== null)).toEqual([true, false]);
    expect(linhas[1].token_hash).toBe(hash);
    const lido = await adm.buscar(fichaId);
    expect(lido.ok && lido.value?.geradoPorNome).toBeTruthy();
    expect(lido.ok && lido.value).toMatchObject({ tokenHash: hash, semente: "semente-2" });
    const auditoria = await adminDoBanco()
      .from("registros_auditoria")
      .select("acao")
      .eq("alvo", fichaId)
      .eq("acao", "ficha.link_gerado");
    expect(auditoria.data).toHaveLength(2);
  });

  it("revoga e reabre por mais 7 dias o mesmo link", async () => {
    const adm = await linksDe("Funcionário do ADM");

    expect((await adm.revogar(fichaId)).ok).toBe(true);
    const semAtivo = await adm.revogar(fichaId);
    expect((await adm.reabrir(fichaId)).ok).toBe(true);

    expect(!semAtivo.ok && semAtivo.error).toBeInstanceOf(ConflictError);
    const atual = (await gravados()).at(-1)!;
    expect(atual).toMatchObject({ token_hash: hash, revogado_em: null });
    const dias = (Date.parse(atual.expira_em) - Date.now()) / 86_400_000;
    expect(Math.round(dias)).toBe(7);
  });

  it("com o link ativo o escritório não escreve na Ficha, e revogar devolve a escrita", async () => {
    const sessao = await entrarComoAtor(ator("Líder do ADM"));
    const fichas = new SupabaseFichaRepository(sessao);
    const links = new SupabaseLinkDaFichaRepository(sessao);
    const comOProspect = async () => {
      const lida = await fichas.buscarPorId(fichaId);
      return lida.ok && lida.value?.comOProspect;
    };

    expect(await comOProspect()).toBe(true);
    const salva = await fichas.salvarPasso(fichaId, "endereco", { cidade: "Recife" });
    const enviada = await fichas.enviar(fichaId);
    const anexo = await sessao.rpc("pode_anexar_na_ficha", {
      p_ficha_id: fichaId,
      p_categoria: "cnh",
    });
    expect(!salva.ok && salva.error).toBeInstanceOf(ConflictError);
    expect(!enviada.ok && enviada.error).toBeInstanceOf(ConflictError);
    expect(anexo.data).toBe(false);
    const registrado = await sessao.rpc("registrar_documento_da_ficha", {
      p_id: crypto.randomUUID(),
      p_ficha_id: fichaId,
      p_categoria: "cnh",
      p_socio_ref: "s1",
      p_rotulo: null,
      p_caminho: `${fichaId}/${crypto.randomUUID()}.pdf`,
      p_nome: "cnh.pdf",
      p_mime: "application/pdf",
      p_tamanho: 10,
    });
    expect(registrado.error?.code).toBe("42501");

    expect((await links.revogar(fichaId)).ok).toBe(true);

    expect(await comOProspect()).toBe(false);
    expect((await fichas.salvarPasso(fichaId, "endereco", { cidade: "Recife" })).ok).toBe(true);
  });

  it.each(["Líder do Societário", "Líder do SN", "Líder da Recepção"])(
    "%s não gera nem vê o link",
    async (nome) => {
      const links = await linksDe(nome);

      const gerado = await links.gerar(fichaId, await hashDoToken(gerarToken()), "semente-3");
      const lido = await links.buscar(fichaId);

      expect(!gerado.ok && gerado.error).toBeInstanceOf(ForbiddenError);
      expect(lido.ok && lido.value).toBeNull();
    },
  );

  it("a tabela é fechada para sessão e anon", async () => {
    const admin = await entrarComoAtor(ator("Admin"));
    const anon = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
      { auth: { persistSession: false } },
    );

    for (const cliente of [admin, anon]) {
      const lido = await cliente.from("ficha_links").select("*");
      expect(lido.error?.code).toBe("42501");
    }
    for (const funcao of ["gerar_link_da_ficha", "link_da_ficha", "reabrir_link_da_ficha"]) {
      const { error } = await anon.rpc(funcao, { p_ficha_id: fichaId });
      expect(error).not.toBeNull();
    }
  });
});
