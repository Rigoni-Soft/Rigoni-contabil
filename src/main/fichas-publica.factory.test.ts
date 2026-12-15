import { createClient } from "@supabase/supabase-js";

import {
  makeAbrirLinkDoProspect,
  makeBuscarAtividadeDoProspect,
  makeCancelarFichasAbandonadas,
  makePreencherPeloLink,
} from "@/main/fichas-publica.factory";
import type { PreencherPeloLinkInput } from "@/modules/fichas/application/ports/in/preencher-pelo-link.provider";
import { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import { SupabaseFichaRepository } from "@/modules/fichas/infra/repositories/ficha.repository";
import { SupabaseLinkDaFichaRepository } from "@/modules/fichas/infra/repositories/link-da-ficha.repository";
import { SupabaseProspectRepository } from "@/modules/fichas/infra/repositories/prospect.repository";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { gerarToken, hashDoToken } from "@/shared/kernel/token-do-link";

import {
  adminDoBanco,
  entrarComoAtor,
  prepararAtores,
  removerAtores,
} from "../../test-support/atores-de-acesso";
import { CASOS_DA_FICHA, type CasoDaFicha } from "../../test-support/casos-de-acesso-da-ficha";

const ator = (nome: string): CasoDaFicha => {
  const caso = CASOS_DA_FICHA.find((item) => item.nome === nome);
  if (!caso) throw new Error(`Caso desconhecido: ${nome}`);
  return caso;
};

const idsCriados: string[] = [];

async function fichaComLink(passoDaEmpresa?: Record<string, unknown>) {
  const id = crypto.randomUUID();
  idsCriados.push(id);
  const supabase = await entrarComoAtor(ator("Líder do ADM"));
  const fichas = new SupabaseFichaRepository(supabase);
  const ficha = Ficha.builder().comId(id).comTipo("abertura").comCriadaPor("q").build();
  if (!ficha.ok) throw ficha.error;
  const token = gerarToken();
  const criada = await fichas.criar(ficha.value);
  if (passoDaEmpresa) {
    const salvo = await fichas.salvarPasso(id, "empresa", passoDaEmpresa);
    if (!salvo.ok) throw salvo.error;
  }
  const link = await new SupabaseLinkDaFichaRepository(supabase).gerar(
    id,
    await hashDoToken(token),
    "semente",
  );
  if (!criada.ok || !link.ok) throw new Error("setup inválido");
  return { id, token };
}

const preencher = (token: string, acao: Record<string, unknown>) =>
  makePreencherPeloLink().execute({ token, ...acao } as PreencherPeloLinkInput);

const linhas = async (tabela: string, coluna: string, valor: string) => {
  const { data, error } = await adminDoBanco().from(tabela).select("*").eq(coluna, valor);
  if (error) throw new Error(`${tabela}: ${error.message}`);
  return data as Record<string, unknown>[];
};

const enviavel = { razaoSocial: ["Oficina do Prospect Ltda"], data: "2027-01-10" };

beforeAll(() => prepararAtores(CASOS_DA_FICHA));

afterAll(async () => {
  const admin = adminDoBanco();
  await admin.from("fichas").delete().in("id", idsCriados);
  await admin.from("registros_auditoria").delete().in("alvo", idsCriados);
  await removerAtores(CASOS_DA_FICHA);
});

describe("ação por token no banco", () => {
  it("o token só alcança a própria Ficha", async () => {
    const minha = await fichaComLink();
    const alheia = await fichaComLink();

    await preencher(minha.token, { acao: "aceitar", declaraAutorizacao: true });
    const gravada = await preencher(minha.token, {
      acao: "salvar_passo",
      passo: "empresa",
      dados: enviavel,
    });
    const semAceite = await preencher(alheia.token, {
      acao: "salvar_passo",
      passo: "empresa",
      dados: enviavel,
    });

    expect(gravada.ok).toBe(true);
    expect(semAceite.ok).toBe(false);
    expect(await linhas("ficha_passos", "ficha_id", minha.id)).toHaveLength(1);
    expect(await linhas("ficha_passos", "ficha_id", alheia.id)).toHaveLength(0);
  });

  it("o aceite guarda momento e versão do texto, sem IP", async () => {
    const { id, token } = await fichaComLink();

    await preencher(token, { acao: "aceitar", declaraAutorizacao: true });

    const [aceite] = await linhas("ficha_aceites", "ficha_id", id);
    expect(Object.keys(aceite).sort()).toEqual(["aceito_em", "ficha_id", "versao_do_texto"]);
    expect(aceite.versao_do_texto).toBe("provisoria-2026-12");
  });

  it("registra o documento do sócio e recusa o que o prospect não anexa", async () => {
    const { id, token } = await fichaComLink();
    const prospects = new SupabaseProspectRepository(adminDoBanco());
    const hash = await hashDoToken(token);
    await preencher(token, { acao: "aceitar", declaraAutorizacao: true });
    const documento = (categoria: string) => {
      const documentoId = crypto.randomUUID();
      return {
        id: documentoId,
        categoria,
        socioRef: "s1",
        rotulo: null,
        caminho: `${id}/${documentoId}.pdf`,
        nomeDoArquivo: "cnh.pdf",
        tipoMime: "application/pdf",
        tamanhoEmBytes: 10,
      };
    };

    const registrado = await prospects.registrarDocumento(hash, documento("cnh"));
    const alheio = await prospects.registrarDocumento(hash, documento("alvara"));

    expect(registrado.ok && registrado.value).toEqual({ versao: 1 });
    expect(!alheio.ok && alheio.error).toBeInstanceOf(ForbiddenError);
    expect(await linhas("ficha_documentos", "ficha_id", id)).toHaveLength(1);
  });

  it("mantém o Regime que o escritório já tinha posto", async () => {
    const { id, token } = await fichaComLink({ regime: "mei" });

    await preencher(token, { acao: "aceitar", declaraAutorizacao: true });
    await preencher(token, { acao: "salvar_passo", passo: "empresa", dados: enviavel });

    const [passo] = await linhas("ficha_passos", "ficha_id", id);
    expect(passo.dados).toMatchObject({ regime: "mei", razaoSocial: enviavel.razaoSocial });
  });

  it("envia, marca a linha do tempo e depois só responde que recebeu", async () => {
    const { id, token } = await fichaComLink();
    await preencher(token, { acao: "aceitar", declaraAutorizacao: true });
    await preencher(token, { acao: "identificar", nome: "Ana", contato: "45 99999-0000" });
    await preencher(token, { acao: "salvar_passo", passo: "empresa", dados: enviavel });

    const enviada = await preencher(token, { acao: "enviar" });
    const depois = await makeAbrirLinkDoProspect().execute(token);

    expect(enviada.ok).toBe(true);
    expect(depois.ok && depois.value).toEqual({ situacao: "recebida" });
    expect((await linhas("fichas", "id", id))[0].estado).toBe("enviada");
    const eventos = await linhas("ficha_linha_do_tempo", "ficha_id", id);
    expect(eventos.map((evento) => evento.evento)).toEqual(
      expect.arrayContaining(["preenchida_pelo_prospect", "enviada_pelo_prospect"]),
    );
  });

  it("para de gravar depois do limite do minuto", async () => {
    const { id, token } = await fichaComLink();
    await preencher(token, { acao: "aceitar", declaraAutorizacao: true });
    await adminDoBanco()
      .from("ficha_consumo")
      .update({
        total: 60,
        minuto: new Date(Math.floor(Date.now() / 60_000) * 60_000).toISOString(),
      })
      .eq("ficha_id", id);

    const gravada = await preencher(token, {
      acao: "salvar_passo",
      passo: "empresa",
      dados: enviavel,
    });

    expect(!gravada.ok && gravada.error.message).toContain("Aguarde um minuto");
  });

  it("busca a atividade pelo link sem devolver regime nem anexos", async () => {
    const { token } = await fichaComLink();

    const achadas = await makeBuscarAtividadeDoProspect().execute({ token, termo: "odontolog" });

    expect(achadas.ok && achadas.value.length).toBeGreaterThan(0);
    expect(achadas.ok && Object.keys(achadas.value[0]).sort()).toEqual(["cnae", "descricao"]);
  });

  it("cancela 7 dias depois do link expirado sem retomada, e só essa", async () => {
    const abandonada = await fichaComLink();
    const recente = await fichaComLink();
    const diasAtras = (dias: number) => new Date(Date.now() - dias * 86_400_000).toISOString();
    const expirar = async (id: string, dias: number) => {
      const admin = adminDoBanco();
      await admin
        .from("fichas")
        .update({ atualizada_em: diasAtras(dias + 1) })
        .eq("id", id);
      await admin
        .from("ficha_links")
        .update({ expira_em: diasAtras(dias) })
        .eq("ficha_id", id);
    };
    await expirar(abandonada.id, 8);
    await expirar(recente.id, 6);

    const feito = await makeCancelarFichasAbandonadas().execute();

    expect(feito.ok && feito.value.canceladas).toBeGreaterThanOrEqual(1);
    const [cancelada] = await linhas("fichas", "id", abandonada.id);
    expect(cancelada.estado).toBe("cancelada");
    expect(cancelada.cancelada_em).not.toBeNull();
    expect((await linhas("fichas", "id", recente.id))[0].estado).toBe("rascunho");
  });

  it("cancela também o link só revogado sem retomada, e não a Ficha com link novo ativo", async () => {
    const revogado = await fichaComLink();
    const recente = await fichaComLink();
    const comLinkNovo = await fichaComLink();
    const diasAtras = (dias: number) => new Date(Date.now() - dias * 86_400_000).toISOString();
    const admin = adminDoBanco();
    const revogarHa = async (id: string, dias: number) => {
      await admin
        .from("fichas")
        .update({ atualizada_em: diasAtras(dias) })
        .eq("id", id);
      await admin
        .from("ficha_links")
        .update({ revogado_em: diasAtras(dias), gerado_em: diasAtras(dias + 7) })
        .eq("ficha_id", id);
    };
    await revogarHa(revogado.id, 8);
    await revogarHa(recente.id, 6);
    await revogarHa(comLinkNovo.id, 8);
    await admin.from("ficha_links").insert({
      ficha_id: comLinkNovo.id,
      token_hash: await hashDoToken(gerarToken()),
      gerado_por: "00000000-0000-0000-0000-000000000000",
      expira_em: new Date(Date.now() + 5 * 86_400_000).toISOString(),
    });

    await makeCancelarFichasAbandonadas().execute();

    expect((await linhas("fichas", "id", revogado.id))[0].estado).toBe("cancelada");
    expect((await linhas("fichas", "id", recente.id))[0].estado).toBe("rascunho");
    expect((await linhas("fichas", "id", comLinkNovo.id))[0].estado).toBe("rascunho");
  });

  it("recusa passo grande demais e escrita de atividades sobre leitura velha", async () => {
    const { token } = await fichaComLink();
    const hash = await hashDoToken(token);
    const prospects = new SupabaseProspectRepository(adminDoBanco());
    await prospects.aceitar(hash, "teste");

    const grande = await prospects.salvarPasso(hash, "empresa", {
      nomeFantasia: "x".repeat(70_000),
    });
    const primeira = await prospects.salvarPasso(
      hash,
      "atividade",
      { atividades: [{ cnae: "1" }] },
      [],
    );
    const velha = await prospects.salvarPasso(
      hash,
      "atividade",
      { atividades: [{ cnae: "2" }] },
      [],
    );
    const atual = await prospects.salvarPasso(
      hash,
      "atividade",
      { atividades: [{ cnae: "1" }, { cnae: "2" }] },
      [{ cnae: "1" }],
    );

    expect(!grande.ok && grande.error).toBeInstanceOf(ValidationError);
    expect(primeira.ok).toBe(true);
    expect(!velha.ok && velha.error).toBeInstanceOf(ConflictError);
    expect(atual.ok).toBe(true);
  });

  it("nem sessão nem anon chamam as funções do prospect", async () => {
    const admin = await entrarComoAtor(ator("Admin"));
    const anon = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
      { auth: { persistSession: false } },
    );

    for (const cliente of [admin, anon]) {
      for (const funcao of ["prospect_abrir", "prospect_enviar"]) {
        const { error } = await cliente.rpc(funcao, { p_hash: "0".repeat(64) });
        expect(error?.code).toBe("42501");
      }
      const job = await cliente.rpc("cancelar_fichas_com_link_abandonado");
      expect(job.error?.code).toBe("42501");
    }
  });
});
