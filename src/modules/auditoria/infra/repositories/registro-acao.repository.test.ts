import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { Client } from "pg";

import { RegistroAcao } from "@/modules/auditoria/domain/entities/registro-acao.entity";

import { exigirSupabaseLocal } from "../../../../../test-support/exigir-supabase-local";
import { SupabaseRegistroAcaoRepository } from "./registro-acao.repository";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU";

const DATABASE_URL =
  process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

exigirSupabaseLocal(SUPABASE_URL, DATABASE_URL);

const ADMIN_ID = "11111111-1111-1111-1111-111111111111";
const FUNCIONARIO_ID = "22222222-2222-2222-2222-222222222222";

async function clienteAutenticadoComoAdminSeed(): Promise<SupabaseClient> {
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { error } = await supabase.auth.signInWithPassword({
    email: "admin@rigonicontabil.local",
    password: "admin123",
  });
  if (error) throw new Error(`Falha ao autenticar o admin do seed: ${error.message}`);
  return supabase;
}

async function clienteAutenticadoComoFuncionarioSeed(): Promise<SupabaseClient> {
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { error } = await supabase.auth.signInWithPassword({
    email: "funcionario.sn@rigonicontabil.local",
    password: "func123",
  });
  if (error) throw new Error(`Falha ao autenticar o funcionário do seed: ${error.message}`);
  return supabase;
}

function clienteServiceRole(): SupabaseClient {
  return createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

type RegistroOverrides = { setor?: string; acao?: string; alvo?: string; resultado?: string };

function registroValido(id: string, ator: string, overrides: RegistroOverrides = {}) {
  const resultado = RegistroAcao.builder()
    .comId(id)
    .comAtor(ator)
    .comSetor(overrides.setor ?? "administrativo")
    .comAcao(overrides.acao ?? "usuario.criar")
    .comAlvo(overrides.alvo ?? "usuário de teste")
    .comResultado(overrides.resultado ?? "sucesso")
    .comDataHora(new Date())
    .build();
  if (!resultado.ok) throw new Error("setup inválido");
  return resultado.value;
}

describe("SupabaseRegistroAcaoRepository (integração)", () => {
  it("salva um registro via service_role, com o ator explícito que o servidor já validou", async () => {
    const repositorio = new SupabaseRegistroAcaoRepository(clienteServiceRole());
    const id = crypto.randomUUID();

    const resultado = await repositorio.salvar(registroValido(id, ADMIN_ID));

    expect(resultado.ok).toBe(true);
    const admin = await clienteAutenticadoComoAdminSeed();
    const { data } = await admin.from("registros_auditoria").select("ator").eq("id", id).single();
    expect(data?.ator).toBe(ADMIN_ID);
  });

  it("rejeita a chamada da RPC por um usuário autenticado comum (EXECUTE revogado, só service_role chama)", async () => {
    const supabase = await clienteAutenticadoComoFuncionarioSeed();
    const repositorio = new SupabaseRegistroAcaoRepository(supabase);

    const resultado = await repositorio.salvar(registroValido(crypto.randomUUID(), FUNCIONARIO_ID));

    expect(resultado.ok).toBe(false);
  });

  it("rejeita insert direto na tabela via Data API, bypassando a RPC", async () => {
    const supabase = await clienteAutenticadoComoFuncionarioSeed();

    const { error } = await supabase.from("registros_auditoria").insert({
      id: crypto.randomUUID(),
      ator: FUNCIONARIO_ID,
      setor: "administrativo",
      acao: "usuario.criar",
      alvo: "evento forjado",
      resultado: "sucesso",
      criado_em: "2020-01-01T00:00:00.000Z",
    });

    expect(error).not.toBeNull();
  });

  it("Admin lista os registros recentes, incluindo o do seed (RLS: registros_auditoria_select_admin)", async () => {
    const supabase = await clienteAutenticadoComoAdminSeed();
    const repositorio = new SupabaseRegistroAcaoRepository(supabase);

    const registros = await repositorio.listar({
      limite: 50,
      alvo: "funcionario.sn@rigonicontabil.local",
    });

    expect(registros.ok).toBe(true);
    if (registros.ok) {
      expect(registros.value.some((r) => r.alvo === "funcionario.sn@rigonicontabil.local")).toBe(
        true,
      );
    }
  });

  it("Funcionário não vê nenhum registro (RLS: só Admin)", async () => {
    const supabase = await clienteAutenticadoComoFuncionarioSeed();
    const repositorio = new SupabaseRegistroAcaoRepository(supabase);

    const registros = await repositorio.listar({
      limite: 50,
      alvo: "funcionario.sn@rigonicontabil.local",
    });

    expect(registros.ok).toBe(true);
    if (registros.ok) expect(registros.value).toEqual([]);
  });

  it("filtra por setor, ação (busca parcial) e resultado", async () => {
    await new SupabaseRegistroAcaoRepository(clienteServiceRole()).salvar(
      registroValido(crypto.randomUUID(), ADMIN_ID, {
        setor: "financeiro",
        acao: "cliente.editar",
        resultado: "falha",
      }),
    );
    const supabase = await clienteAutenticadoComoAdminSeed();
    const repositorio = new SupabaseRegistroAcaoRepository(supabase);

    const porSetor = await repositorio.listar({ limite: 50, setor: "financeiro" });
    expect(porSetor.ok).toBe(true);
    if (porSetor.ok) {
      expect(porSetor.value.every((r) => r.setor === "financeiro")).toBe(true);
      expect(porSetor.value.length).toBeGreaterThan(0);
    }

    const porAcaoParcial = await repositorio.listar({ limite: 50, acao: "cliente" });
    expect(porAcaoParcial.ok).toBe(true);
    if (porAcaoParcial.ok) {
      expect(porAcaoParcial.value.some((r) => r.acao === "cliente.editar")).toBe(true);
    }

    const porResultado = await repositorio.listar({ limite: 50, resultado: "falha" });
    expect(porResultado.ok).toBe(true);
    if (porResultado.ok) {
      expect(porResultado.value.every((r) => r.resultado === "falha")).toBe(true);
      expect(porResultado.value.length).toBeGreaterThan(0);
    }
  });

  it("o campo de busca é expandido em linha, sem chamada de função por linha", async () => {
    const banco = new Client({ connectionString: DATABASE_URL });
    await banco.connect();
    try {
      const { rows } = await banco.query(
        `explain (verbose, costs off) select r.id from public.registros_auditoria r
         where r.busca_acao ~* 'x' and r.busca_alvo ~* 'x'`,
      );

      const plano = rows.map((linha) => linha["QUERY PLAN"]).join("\n");
      expect(plano).toContain("unaccent(");
      expect(plano).not.toMatch(/busca_acao|busca_alvo|sem_acento/);
    } finally {
      await banco.end();
    }
  });

  describe("filtros de ação e alvo pela busca", () => {
    const marca = crypto.randomUUID();
    const comCuringa = crypto.randomUUID();
    const semCuringa = crypto.randomUUID();

    beforeAll(async () => {
      const gravador = new SupabaseRegistroAcaoRepository(clienteServiceRole());
      for (const [id, alvo] of [
        [comCuringa, `${marca} Conceição 100% a_b c*d`],
        [semCuringa, `${marca} Padaria 100 axb cxd`],
      ]) {
        const salvo = await gravador.salvar(
          registroValido(id, ADMIN_ID, { acao: "cliente.alteração", alvo }),
        );
        if (!salvo.ok) throw new Error(salvo.error.message);
      }
    });

    async function idsListados(filtro: { acao?: string; alvo?: string }) {
      const repositorio = new SupabaseRegistroAcaoRepository(
        await clienteAutenticadoComoAdminSeed(),
      );
      const registros = await repositorio.listar({ limite: 50, ...filtro });
      if (!registros.ok) throw new Error(registros.error.message);
      return registros.value
        .map((registro) => registro.id)
        .filter((id) => id === comCuringa || id === semCuringa)
        .sort();
    }

    it.each(["100%", "a_b", "c*d"])("trata o curinga de %p como texto", async (termo) => {
      expect(await idsListados({ alvo: `${marca} ${termo}` })).toEqual([comCuringa]);
    });

    it("não casa tudo com o curinga sozinho", async () => {
      expect(await idsListados({ alvo: "%" })).toEqual([comCuringa]);
    });

    it("casa sem acento nem caixa, com as palavras em qualquer ordem", async () => {
      expect(await idsListados({ alvo: `CONCEICAO ${marca}` })).toEqual([comCuringa]);
    });

    it("casa a ação acentuada com o termo sem acento, e o contrário", async () => {
      const ambos = [comCuringa, semCuringa].sort();

      expect(await idsListados({ acao: "ALTERACAO", alvo: marca })).toEqual(ambos);
      expect(await idsListados({ acao: "alteração", alvo: marca })).toEqual(ambos);
    });
  });

  it("filtra por período (dataInicio/dataFim), excluindo o que está fora da janela", async () => {
    const supabase = await clienteAutenticadoComoAdminSeed();
    const repositorio = new SupabaseRegistroAcaoRepository(supabase);

    const registros = await repositorio.listar({
      limite: 50,
      dataInicio: "2099-01-01T00:00:00.000Z",
      dataFim: "2099-01-02T23:59:59.999Z",
    });

    expect(registros.ok).toBe(true);
    if (registros.ok) expect(registros.value).toEqual([]);
  });
});
