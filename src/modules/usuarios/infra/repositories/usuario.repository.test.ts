import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { ResolverNomesDeAtores } from "@/modules/usuarios/application/use-cases/resolver-nomes-de-atores.use-case";
import { Usuario, type UsuarioId } from "@/modules/usuarios/domain/entities/usuario.entity";
import { Setor } from "@/modules/usuarios/domain/value-objects/setor.vo";
import { ATOR_DE_SISTEMA_ID } from "@/shared/kernel/ator-de-sistema";

import { SupabaseUsuarioRepository } from "./usuario.repository";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU";

const ADMIN_ID = "11111111-1111-1111-1111-111111111111" as UsuarioId;
const FUNCIONARIO_SN_ID = "22222222-2222-2222-2222-222222222222" as UsuarioId;
const FUNCIONARIO_FINANCEIRO_ID = "33333333-3333-3333-3333-333333333333" as UsuarioId;
const LIDER_CONTABIL_ID = "44444444-4444-4444-4444-444444444444" as UsuarioId;
const FUNCIONARIO_FINANCEIRO_2_ID = "55555555-5555-5555-5555-555555555555" as UsuarioId;

async function clienteAutenticado(email: string, senha: string): Promise<SupabaseClient> {
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error) throw new Error(`Falha ao autenticar ${email}: ${error.message}`);
  return supabase;
}

const comoAdmin = () => clienteAutenticado("admin@rigonicontabil.local", "admin123");
const comoFuncionarioSN = () =>
  clienteAutenticado("funcionario.sn@rigonicontabil.local", "func123");
const comoFuncionarioFinanceiro = () =>
  clienteAutenticado("funcionario.financeiro@rigonicontabil.local", "func123");
const comoLiderContabil = () =>
  clienteAutenticado("lider.contabil@rigonicontabil.local", "lider123");

async function criarContaAuthDeTeste(): Promise<{ id: string; email: string }> {
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const email = `teste-${crypto.randomUUID()}@rigonicontabil.local`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: "senha-de-teste-123",
    email_confirm: true,
  });
  if (error || !data.user) throw new Error(`Falha ao criar conta de teste: ${error?.message}`);
  return { id: data.user.id, email };
}

async function criarContaComSenhaVencida(
  papel: "admin" | "funcionario",
  setor: string,
): Promise<{ id: string; email: string; senha: string }> {
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const email = `teste-vencido-${crypto.randomUUID()}@rigonicontabil.local`;
  const senha = "senha-provisoria-vencida-123";
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: senha,
    email_confirm: true,
  });
  if (error || !data.user) throw new Error(`Falha ao criar conta de teste: ${error?.message}`);

  const { error: erroPerfil } = await admin.from("perfis").insert({
    id: data.user.id,
    nome: "Usuário Senha Vencida",
    email,
    papel,
    setor,
    senha_trocada_em: null,
    senha_provisoria_expira_em: new Date(Date.now() - 1000).toISOString(),
  });
  if (erroPerfil) throw new Error(`Falha ao salvar perfil de teste: ${erroPerfil.message}`);

  return { id: data.user.id, email, senha };
}

function usuarioValido(id: string, setor = "simples_nacional"): Usuario {
  const resultado = Usuario.builder()
    .comId(id)
    .comNome("Usuário de Teste")
    .comEmail(`usuario-${id}@rigonicontabil.local`)
    .comPapel("funcionario")
    .comSetor(setor)
    .build();
  if (!resultado.ok) throw new Error("setup inválido");
  return resultado.value;
}

describe("SupabaseUsuarioRepository (integração)", () => {
  it("busca o próprio perfil (RLS: perfis_select_proprio) e reconstitui o Usuario", async () => {
    const supabase = await comoAdmin();
    const repositorio = new SupabaseUsuarioRepository(supabase);

    const resultado = await repositorio.buscarPorId(ADMIN_ID);

    expect(resultado.ok).toBe(true);
    if (resultado.ok) {
      expect(resultado.value?.papel.ehAdmin()).toBe(true);
      expect(resultado.value?.setor.slug).toBe("administrativo");
    }
  });

  it("devolve ok(null) para um id inexistente — ausência, não erro", async () => {
    const supabase = await comoAdmin();
    const repositorio = new SupabaseUsuarioRepository(supabase);

    const resultado = await repositorio.buscarPorId(
      "00000000-0000-0000-0000-000000000000" as UsuarioId,
    );

    expect(resultado).toEqual({ ok: true, value: null });
  });

  it("devolve erro (não ausência) quando o Postgres rejeita a consulta, ex.: id malformado", async () => {
    const supabase = await comoAdmin();
    const repositorio = new SupabaseUsuarioRepository(supabase);

    const resultado = await repositorio.buscarPorId("id-nao-e-um-uuid" as UsuarioId);

    expect(resultado.ok).toBe(false);
  });

  describe("isolamento por setor (RLS)", () => {
    it("Admin → outro setor: permitido", async () => {
      const supabase = await comoAdmin();
      const repositorio = new SupabaseUsuarioRepository(supabase);

      const resultado = await repositorio.buscarPorId(FUNCIONARIO_SN_ID);

      expect(resultado.ok).toBe(true);
      if (resultado.ok) expect(resultado.value?.setor.slug).toBe("simples_nacional");
    });

    it("Funcionário → próprio setor (o próprio perfil): permitido", async () => {
      const supabase = await comoFuncionarioSN();
      const repositorio = new SupabaseUsuarioRepository(supabase);

      const resultado = await repositorio.buscarPorId(FUNCIONARIO_SN_ID);

      expect(resultado.ok).toBe(true);
      if (resultado.ok) expect(resultado.value?.papel.valor).toBe("funcionario");
    });

    it("Funcionário → outro setor: negado", async () => {
      const supabase = await comoFuncionarioSN();
      const repositorio = new SupabaseUsuarioRepository(supabase);

      const resultado = await repositorio.buscarPorId(FUNCIONARIO_FINANCEIRO_ID);

      expect(resultado).toEqual({ ok: true, value: null });
    });

    it("Líder → próprio setor (o próprio perfil): permitido", async () => {
      const supabase = await comoLiderContabil();
      const repositorio = new SupabaseUsuarioRepository(supabase);

      const resultado = await repositorio.buscarPorId(LIDER_CONTABIL_ID);

      expect(resultado.ok).toBe(true);
      if (resultado.ok) expect(resultado.value?.papel.ehLiderSetor()).toBe(true);
    });

    it("Líder → outro setor: negado", async () => {
      const supabase = await comoLiderContabil();
      const repositorio = new SupabaseUsuarioRepository(supabase);

      const resultado = await repositorio.buscarPorId(FUNCIONARIO_SN_ID);

      expect(resultado).toEqual({ ok: true, value: null });
    });

    it("Funcionário → outro Funcionário do mesmo setor: permitido (perfis_select_mesmo_setor)", async () => {
      const supabase = await comoFuncionarioFinanceiro();
      const repositorio = new SupabaseUsuarioRepository(supabase);

      const resultado = await repositorio.buscarPorId(FUNCIONARIO_FINANCEIRO_2_ID);

      expect(resultado.ok).toBe(true);
      if (resultado.ok) expect(resultado.value?.setor.slug).toBe("financeiro");
    });
  });

  it("Admin cria um perfil novo dentro do ADM (RLS: perfis_insert_matriz)", async () => {
    const supabase = await comoAdmin();
    const repositorio = new SupabaseUsuarioRepository(supabase);
    const { id } = await criarContaAuthDeTeste();

    const resultado = await repositorio.criar(usuarioValido(id, "administrativo"));

    expect(resultado.ok).toBe(true);
    const salvo = await repositorio.buscarPorId(id as UsuarioId);
    expect(salvo.ok).toBe(true);
    if (salvo.ok) expect(salvo.value?.papel.valor).toBe("funcionario");
  });

  it("Funcionário não pode criar perfil (RLS)", async () => {
    const supabase = await comoFuncionarioSN();
    const repositorio = new SupabaseUsuarioRepository(supabase);
    const { id } = await criarContaAuthDeTeste();

    const resultado = await repositorio.criar(usuarioValido(id));

    expect(resultado.ok).toBe(false);
  });

  describe("Líder insere perfil direto na Data API (RLS: perfis_insert_matriz)", () => {
    async function inserirComoLiderContabil(papel: string, setor: string) {
      const { id, email } = await criarContaAuthDeTeste();
      const supabase = await comoLiderContabil();
      return supabase
        .from("perfis")
        .insert({ id, nome: "Perfil de teste RLS", email, papel, setor });
    }

    it("Funcionário do próprio setor: permitido", async () => {
      const { error } = await inserirComoLiderContabil("funcionario", "contabil");

      expect(error).toBeNull();
    });

    it("outro Líder (papel lider_setor) no próprio setor: negado", async () => {
      const { error } = await inserirComoLiderContabil("lider_setor", "contabil");

      expect(error?.message).toMatch(/row-level security/i);
    });

    it("Funcionário de outro setor: negado", async () => {
      const { error } = await inserirComoLiderContabil("funcionario", "financeiro");

      expect(error?.message).toMatch(/row-level security/i);
    });
  });

  describe("senha provisória vencida (RLS: meu_papel()/meu_setor() endurecidos)", () => {
    it("papel 'admin' com senha vencida perde o bypass de admin (meu_papel() devolve NULL)", async () => {
      const { email, senha } = await criarContaComSenhaVencida("admin", "administrativo");
      const supabase = await clienteAutenticado(email, senha);
      const repositorio = new SupabaseUsuarioRepository(supabase);

      const resultado = await repositorio.buscarPorId(FUNCIONARIO_SN_ID);

      expect(resultado).toEqual({ ok: true, value: null });
    });

    it("mesmo setor com senha vencida perde o acesso a colegas (meu_setor() devolve NULL)", async () => {
      const { email, senha } = await criarContaComSenhaVencida("funcionario", "financeiro");
      const supabase = await clienteAutenticado(email, senha);
      const repositorio = new SupabaseUsuarioRepository(supabase);

      const resultado = await repositorio.buscarPorId(FUNCIONARIO_FINANCEIRO_ID);

      expect(resultado).toEqual({ ok: true, value: null });
    });

    it("mesmo com a senha vencida, o próprio perfil continua legível (perfis_select_proprio não usa meu_papel/meu_setor)", async () => {
      const { id, email, senha } = await criarContaComSenhaVencida("funcionario", "financeiro");
      const supabase = await clienteAutenticado(email, senha);
      const repositorio = new SupabaseUsuarioRepository(supabase);

      const resultado = await repositorio.buscarPorId(id as UsuarioId);

      expect(resultado.ok).toBe(true);
      if (resultado.ok) expect(resultado.value?.email).toBe(email);
    });
  });

  async function criarPerfilDesativado() {
    const conta = await criarContaAuthDeTeste();
    const servico = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const nomeDoDesativado = `Desativado ${conta.id.slice(0, 8)}`;
    const { error } = await servico.from("perfis").insert({
      id: conta.id,
      nome: nomeDoDesativado,
      email: conta.email,
      papel: "funcionario",
      setor: "simples_nacional",
      desativado_em: new Date().toISOString(),
    });
    if (error) throw new Error(`Falha ao salvar perfil de teste: ${error.message}`);
    const { data: admin } = await servico.from("perfis").select("nome").eq("id", ADMIN_ID).single();
    return { conta, nomeDoDesativado, admin };
  }

  it("listarNomesPorIds lê ativo e desativado numa consulta, só id e nome, e deixa de fora o id sem perfil", async () => {
    const { conta, nomeDoDesativado, admin } = await criarPerfilDesativado();
    const repositorio = new SupabaseUsuarioRepository(await comoAdmin());

    const resultado = await repositorio.listarNomesPorIds([
      ADMIN_ID,
      conta.id,
      crypto.randomUUID(),
    ]);

    expect(resultado.ok).toBe(true);
    if (resultado.ok) {
      expect(Object.fromEntries(resultado.value)).toEqual({
        [ADMIN_ID]: admin?.nome,
        [conta.id]: nomeDoDesativado,
      });
    }
  });

  it("ResolverNomesDeAtores pela porta real: ativo, desativado, sistema, ausente e repetido numa leitura", async () => {
    const { conta, nomeDoDesativado, admin } = await criarPerfilDesativado();
    const ausente = crypto.randomUUID();
    const resolver = new ResolverNomesDeAtores(new SupabaseUsuarioRepository(await comoAdmin()));

    const resultado = await resolver.execute([
      ADMIN_ID,
      conta.id,
      ATOR_DE_SISTEMA_ID,
      ausente,
      ADMIN_ID,
    ]);

    expect(resultado).toEqual({
      ok: true,
      value: {
        [ADMIN_ID]: admin?.nome,
        [conta.id]: nomeDoDesativado,
        [ATOR_DE_SISTEMA_ID]: "Sistema",
        [ausente]: "Usuário removido",
      },
    });
  });

  it("listarNomesPorIds recusado pelo banco devolve mensagem genérica e registra o detalhe", async () => {
    const registrados: string[] = [];
    const repositorio = new SupabaseUsuarioRepository(
      createClient(SUPABASE_URL, SUPABASE_ANON_KEY),
      { registrar: (...partes: string[]) => registrados.push(partes.join(" ")) },
    );

    const resultado = await repositorio.listarNomesPorIds([ADMIN_ID]);

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error.message).toBe("Falha ao ler o nome dos usuários.");
    expect(registrados).toEqual([expect.stringContaining("permission denied")]);
  });

  it("listarNomesPorIds com conjunto vazio devolve vazio", async () => {
    const repositorio = new SupabaseUsuarioRepository(await comoAdmin());

    expect(await repositorio.listarNomesPorIds([])).toEqual({ ok: true, value: new Map() });
  });

  it("buscarLiderAtivoDoSetor devolve o Líder do Setor (seed: contabil) e null onde não há", async () => {
    const repositorio = new SupabaseUsuarioRepository(await comoAdmin());
    const contabil = Setor.criar("contabil");
    const recepcao = Setor.criar("recepcao");
    if (!contabil.ok || !recepcao.ok) throw new Error("setup inválido");

    const comLider = await repositorio.buscarLiderAtivoDoSetor(contabil.value);
    const semLider = await repositorio.buscarLiderAtivoDoSetor(recepcao.value);

    expect(comLider.ok && comLider.value?.id).toBe(LIDER_CONTABIL_ID);
    expect(semLider).toEqual({ ok: true, value: null });
  });
});
