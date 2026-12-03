import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { Client } from "pg";

import { RegistrarAcao } from "@/modules/auditoria/application/use-cases/registrar-acao.use-case";
import { SupabaseRegistroAcaoRepository } from "@/modules/auditoria/infra/repositories/registro-acao.repository";
import type { AuditoriaPort } from "@/modules/usuarios/application/ports/out/auditoria.provider";
import { AlterarPapelUsuario } from "@/modules/usuarios/application/use-cases/alterar-papel-usuario.use-case";
import { DesativarUsuario } from "@/modules/usuarios/application/use-cases/desativar-usuario.use-case";
import { SupabaseAlteracaoPapelGateway } from "@/modules/usuarios/infra/gateways/supabase-alteracao-papel.gateway";
import { SupabaseDesativacaoGateway } from "@/modules/usuarios/infra/gateways/supabase-desativacao.gateway";
import { SupabaseSessaoGateway } from "@/modules/usuarios/infra/gateways/supabase-sessao.gateway";
import { ok } from "@/shared/kernel/result";

import { criarAdminLocal, URL_LOCAL } from "../../../../../test-support/admin-supabase-local";
import {
  CASOS_DA_MATRIZ,
  PERFIL_DE_QUEM_AGE,
  type QuemAge,
} from "../../../../../test-support/casos-da-matriz-de-pessoas";
import { exigirSupabaseLocal } from "../../../../../test-support/exigir-supabase-local";
import { SupabaseUsuarioRepository } from "./usuario.repository";

const SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU";
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const URL_DO_BANCO = process.env.NEXT_PUBLIC_SUPABASE_URL ?? URL_LOCAL;
const SENHA = "senha-de-teste-123";
const DATABASE_URL =
  process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

exigirSupabaseLocal(URL_DO_BANCO, DATABASE_URL);

const ADMIN_ID = "11111111-1111-1111-1111-111111111111";
const FUNCIONARIO_DO_ADM_ID = "ffffffff-ffff-ffff-ffff-ffffffffffff";

const servico = criarAdminLocal(SERVICE_KEY);
const criados: string[] = [];
const emails: Record<string, string> = {};
let quemAge: Record<QuemAge, string>;
let doAdmSuspensos: string[] = [];
const rebaixados: string[] = [];

async function liberarLideranca(setor: string) {
  const { data, error } = await servico
    .from("perfis")
    .update({ papel: "funcionario" })
    .eq("setor", setor)
    .eq("papel", "lider_setor")
    .select("id");
  if (error) throw new Error(error.message);
  rebaixados.push(...data.map((p) => p.id));
}

async function criarPerfil(papel: string, setor: string, { senhaTrocada = true } = {}) {
  const email = `matriz-403-${crypto.randomUUID()}@teste.local`;
  const { data, error } = await servico.auth.admin.createUser({
    email,
    password: SENHA,
    email_confirm: true,
  });
  if (error || !data.user) throw new Error(`Falha ao criar ${email}: ${error?.message}`);
  criados.push(data.user.id);
  emails[data.user.id] = email;
  const perfil = await servico.from("perfis").insert({
    id: data.user.id,
    nome: "Pessoa 403",
    email,
    papel,
    setor,
    senha_trocada_em: senhaTrocada ? new Date().toISOString() : null,
  });
  if (perfil.error) throw new Error(perfil.error.message);
  return data.user.id;
}

async function entrar(id: string): Promise<SupabaseClient> {
  const cliente = createClient(URL_DO_BANCO, ANON_KEY, { auth: { persistSession: false } });
  const { error } = await cliente.auth.signInWithPassword({ email: emails[id], password: SENHA });
  if (error) throw new Error(`Falha ao autenticar: ${error.message}`);
  return cliente;
}

async function noBanco(
  atorId: string,
  acao: string,
  alvo: { papel: string; setor: string },
  alvoId: string | null,
): Promise<boolean> {
  const { data, error } = await servico.rpc("pode_sobre_pessoa", {
    ator_id: atorId,
    acao,
    alvo_papel: alvo.papel,
    alvo_setor: alvo.setor,
    alvo_id: alvoId,
  });
  if (error) throw new Error(error.message);
  return data as boolean;
}

async function comoUnicoDoAdm<T>(id: string, verificar: () => Promise<T>): Promise<T> {
  const { data } = await servico
    .from("perfis")
    .select("id")
    .eq("setor", "administrativo")
    .neq("papel", "admin")
    .neq("id", id)
    .is("desativado_em", null);
  doAdmSuspensos = (data ?? []).map((p) => p.id);
  await servico
    .from("perfis")
    .update({ desativado_em: new Date().toISOString() })
    .in("id", doAdmSuspensos);
  try {
    return await verificar();
  } finally {
    await servico.from("perfis").update({ desativado_em: null }).in("id", doAdmSuspensos);
  }
}

beforeAll(async () => {
  await liberarLideranca("administrativo");
  quemAge = {
    admin: ADMIN_ID,
    funcionarioDoAdm: FUNCIONARIO_DO_ADM_ID,
    liderDoAdm: await criarPerfil("lider_setor", "administrativo"),
    liderDeOutro: await criarPerfil("lider_setor", "societario"),
    funcionarioDeOutro: await criarPerfil("funcionario", "societario"),
  };
});

afterAll(async () => {
  for (const id of criados) await servico.auth.admin.deleteUser(id);
  await servico.from("perfis").update({ papel: "lider_setor" }).in("id", rebaixados);
});

describe("último usuário ativo do ADM", () => {
  it("quem ainda não trocou a Senha provisória não conta como substituto", async () => {
    const resposta = await comoUnicoDoAdm(FUNCIONARIO_DO_ADM_ID, async () => {
      await criarPerfil("funcionario", "administrativo", { senhaTrocada: false });
      return noBanco(
        ADMIN_ID,
        "desativar",
        { papel: "funcionario", setor: "administrativo" },
        FUNCIONARIO_DO_ADM_ID,
      );
    });

    expect(resposta).toBe(false);
  });
});

describe("alterar_papel_usuario e a desativação do ator", () => {
  it("espera a desativação em andamento e recusa quem acabou de sair", async () => {
    const ator = await criarPerfil("funcionario", "administrativo");
    const alvo = await criarPerfil("funcionario", "financeiro");
    await liberarLideranca("financeiro");
    const [desativando, promovendo] = [DATABASE_URL, DATABASE_URL].map(
      (connectionString) => new Client({ connectionString }),
    );
    await Promise.all([desativando.connect(), promovendo.connect()]);

    try {
      await desativando.query("begin");
      await desativando.query("select public.desativar_usuario($1::uuid, $2::uuid)", [
        ator,
        ADMIN_ID,
      ]);
      const promocao = promovendo
        .query(
          "select public.alterar_papel_usuario($1::uuid, $2::uuid, 'lider_setor'::public.papel)",
          [alvo, ator],
        )
        .then(
          () => "promoveu",
          (erro: { code?: string }) => erro.code,
        );
      await new Promise((resolver) => setTimeout(resolver, 300));
      await desativando.query("commit");

      expect(await promocao).toBe("42501");
    } finally {
      await Promise.all([desativando.end(), promovendo.end()]);
    }
  });
});

const noSetorDeTeste = (quem: QuemAge, setor: string) =>
  setor === PERFIL_DE_QUEM_AGE[quem].setor && setor === "rh" ? "societario" : setor;

describe("pode_sobre_pessoa concorda com a matriz do TypeScript", () => {
  it.each(CASOS_DA_MATRIZ)(
    "$quem $acao $alvo.papel de $alvo.setor (próprio=$alvo.proprio) → $pode",
    async ({ quem, acao, alvo, pode }) => {
      const atorId = quemAge[quem];
      const alvoNoBanco = { papel: alvo.papel, setor: noSetorDeTeste(quem, alvo.setor) };
      const perguntar = (alvoId: string | null) => noBanco(atorId, acao, alvoNoBanco, alvoId);

      const resposta = alvo.ultimoDoAdm
        ? await comoUnicoDoAdm(FUNCIONARIO_DO_ADM_ID, () => perguntar(FUNCIONARIO_DO_ADM_ID))
        : await perguntar(alvo.proprio ? atorId : null);

      expect(resposta).toBe(pode);
    },
  );
});

describe("RLS de perfis segue a matriz", () => {
  const inserir = async (quem: QuemAge, papel: string, setor: string) => {
    const email = `matriz-403-novo-${crypto.randomUUID()}@teste.local`;
    const conta = await servico.auth.admin.createUser({
      email,
      password: SENHA,
      email_confirm: true,
    });
    const id = conta.data.user!.id;
    criados.push(id);
    const sessao =
      quem === "admin" || quem === "funcionarioDoAdm"
        ? await entrarDoSeed(quem)
        : await entrar(quemAge[quem]);
    const { error } = await sessao
      .from("perfis")
      .insert({ id, nome: "Novo 403", email, papel, setor });
    return error?.code ?? null;
  };

  async function entrarDoSeed(quem: "admin" | "funcionarioDoAdm") {
    const cliente = createClient(URL_DO_BANCO, ANON_KEY, { auth: { persistSession: false } });
    const credencial =
      quem === "admin"
        ? { email: "admin@rigonicontabil.local", password: "admin123" }
        : { email: "funcionario.adm@rigonicontabil.local", password: "func123" };
    const { error } = await cliente.auth.signInWithPassword(credencial);
    if (error) throw new Error(error.message);
    return cliente;
  }

  it.each<[QuemAge, string, string, string | null]>([
    ["funcionarioDoAdm", "lider_setor", "tributario", null],
    ["funcionarioDoAdm", "funcionario", "tributario", "42501"],
    ["admin", "funcionario", "tributario", "42501"],
    ["admin", "funcionario", "administrativo", null],
    ["liderDeOutro", "funcionario", "societario", null],
    ["liderDeOutro", "funcionario", "tributario", "42501"],
    ["funcionarioDeOutro", "funcionario", "societario", "42501"],
  ])("%s insere %s em %s → %s", async (quem, papel, setor, codigo) => {
    expect(await inserir(quem, papel, setor)).toBe(codigo);
  });

  it.each(["senha_trocada_em", "senha_auth_alterada_em", "desativado_em", "banido_em"])(
    "ninguém grava %s ao inserir o perfil",
    async (coluna) => {
      const email = `matriz-403-estado-${crypto.randomUUID()}@teste.local`;
      const conta = await servico.auth.admin.createUser({
        email,
        password: SENHA,
        email_confirm: true,
      });
      const id = conta.data.user!.id;
      criados.push(id);
      const sessao = await entrarDoSeed("admin");

      const { error } = await sessao.from("perfis").insert({
        id,
        nome: "Novo 403",
        email,
        papel: "funcionario",
        setor: "administrativo",
        [coluna]: new Date().toISOString(),
      });

      expect(error?.code).toBe("42501");
    },
  );

  it("o ADM lê perfis de qualquer Setor; o Funcionário comum, só do próprio", async () => {
    const doAdm = await entrarDoSeed("funcionarioDoAdm");
    const comum = await entrar(quemAge.funcionarioDeOutro);
    const lerLiderRh = (cliente: SupabaseClient) =>
      cliente.from("perfis").select("id").eq("email", "lider.rh@rigonicontabil.local");

    expect((await lerLiderRh(doAdm)).data).toHaveLength(1);
    expect((await lerLiderRh(comum)).data).toEqual([]);
  });
});

describe("desativar, promover e rebaixar obedecem à matriz", () => {
  const usuarios = new SupabaseUsuarioRepository(servico);
  const registrarAcao = new RegistrarAcao(new SupabaseRegistroAcaoRepository(servico));
  const auditoria: AuditoriaPort = {
    registrar: async (input) => {
      const registrado = await registrarAcao.execute(input);
      return registrado.ok ? ok(undefined) : registrado;
    },
  };
  const erros = { registrar: () => undefined };
  const sessaoDe = (id: string) =>
    Object.assign(new SupabaseSessaoGateway(servico), { usuarioAtualId: async () => id });
  const semEfeito = async () => ok(undefined);

  const alterarComo = (id: string) =>
    new AlterarPapelUsuario(
      sessaoDe(id),
      usuarios,
      new SupabaseAlteracaoPapelGateway(servico),
      auditoria,
      erros,
      usuarios,
    );
  const desativarComo = (id: string, doAtor = usuarios) =>
    new DesativarUsuario(
      sessaoDe(id),
      doAtor,
      new SupabaseDesativacaoGateway(servico),
      { banirConta: semEfeito } as never,
      { apagar: semEfeito } as never,
      { definir: semEfeito },
      auditoria,
      erros,
      usuarios,
    );

  async function registrosDe(email: string) {
    const { data } = await servico
      .from("registros_auditoria")
      .select("acao, resultado")
      .eq("alvo", email)
      .order("criado_em");
    return (data ?? []).map((r) => `${r.acao} ${r.resultado}`);
  }

  it("recusa o Admin fora do ADM, com Registro de recusa, e a RPC repete a recusa", async () => {
    const alvo = await criarPerfil("funcionario", "tributario");

    const pelaAplicacao = await desativarComo(ADMIN_ID).execute({ usuarioId: alvo });
    const peloBanco = await servico.rpc("alterar_papel_usuario", {
      alvo_id: alvo,
      ator_id: ADMIN_ID,
      novo_papel: "lider_setor",
    });

    expect(!pelaAplicacao.ok && pelaAplicacao.error.code).toBe("FORBIDDEN");
    expect(peloBanco.error?.code).toBe("42501");
    expect(await registrosDe(emails[alvo])).toEqual(["usuario.desativar falha"]);
  });

  it("recusa promover e rebaixar pelo Admin fora do ADM, com Registro de recusa", async () => {
    const funcionario = await criarPerfil("funcionario", "tributario");
    const lider = quemAge.liderDeOutro;

    const promocao = await alterarComo(ADMIN_ID).execute({
      usuarioId: funcionario,
      papel: "lider_setor",
    });
    const rebaixamento = await alterarComo(ADMIN_ID).execute({
      usuarioId: lider,
      papel: "funcionario",
    });
    const peloBanco = await servico.rpc("alterar_papel_usuario", {
      alvo_id: lider,
      ator_id: ADMIN_ID,
      novo_papel: "funcionario",
    });

    expect(!promocao.ok && promocao.error.code).toBe("FORBIDDEN");
    expect(!rebaixamento.ok && rebaixamento.error.code).toBe("FORBIDDEN");
    expect(peloBanco.error?.code).toBe("42501");
    expect(await registrosDe(emails[funcionario])).toEqual(["usuario.promover falha"]);
    expect(await registrosDe(emails[lider])).toEqual(["usuario.rebaixar falha"]);
  });

  it("recusa sobre alvo que o ator não enxerga fica com o e-mail do alvo", async () => {
    const alvo = await criarPerfil("funcionario", "tributario");
    const lider = quemAge.liderDeOutro;
    const comRls = new SupabaseUsuarioRepository(await entrar(lider));

    const resultado = await desativarComo(lider, comRls).execute({ usuarioId: alvo });

    expect(!resultado.ok && resultado.error.code).toBe("FORBIDDEN");
    expect(await registrosDe(emails[alvo])).toEqual(["usuario.desativar falha"]);
  });

  it("o ADM promove, rebaixa e desativa em qualquer Setor", async () => {
    const alvo = await criarPerfil("funcionario", "financeiro");
    await liberarLideranca("financeiro");
    const adm = FUNCIONARIO_DO_ADM_ID;

    expect((await alterarComo(adm).execute({ usuarioId: alvo, papel: "lider_setor" })).ok).toBe(
      true,
    );
    expect((await alterarComo(adm).execute({ usuarioId: alvo, papel: "funcionario" })).ok).toBe(
      true,
    );
    expect((await desativarComo(adm).execute({ usuarioId: alvo })).ok).toBe(true);
    expect(await registrosDe(emails[alvo])).toEqual([
      "usuario.promover sucesso",
      "usuario.rebaixar sucesso",
      "usuario.desativar sucesso",
    ]);
  });
});
