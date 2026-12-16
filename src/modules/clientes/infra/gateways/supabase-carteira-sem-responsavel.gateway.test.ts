import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { SupabaseUsuarioRepository } from "@/modules/usuarios/infra/repositories/usuario.repository";

import { criarAdminLocal, URL_LOCAL } from "../../../../../test-support/admin-supabase-local";
import { exigirSupabaseLocal } from "../../../../../test-support/exigir-supabase-local";
import { SupabaseCarteiraSemResponsavelGateway } from "./supabase-carteira-sem-responsavel.gateway";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? URL_LOCAL;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU";

exigirSupabaseLocal(SUPABASE_URL);

const servico = criarAdminLocal(SERVICE_KEY);
const marca = crypto.randomUUID().slice(0, 8);
const ADMIN_ID = "11111111-1111-1111-1111-111111111111";
const semResponsavelNoSn = crypto.randomUUID();
const foraDoSn = crypto.randomUUID();
const CLIENTES = [semResponsavelNoSn, foraDoSn];

const cnpj = () => String(Math.floor(Math.random() * 1e14)).padStart(14, "0");

async function entrar(email: string, password: string): Promise<SupabaseClient> {
  const supabase = createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false } });
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`Falha ao autenticar ${email}: ${error.message}`);
  return supabase;
}

const comoAdmin = () => entrar("admin@rigonicontabil.local", "admin123");
const comoLiderRh = () => entrar("lider.rh@rigonicontabil.local", "lider123");
const comoFuncionario = () => entrar("funcionario.sn@rigonicontabil.local", "func123");

async function minhasLinhas(supabase: SupabaseClient, setor: string) {
  const gateway = new SupabaseCarteiraSemResponsavelGateway(supabase);
  const minhas = [];
  for (let pagina = 1; ; pagina += 1) {
    const lidas = await gateway.listarPagina(setor, pagina, 100);
    if (!lidas.ok) throw new Error(lidas.error.message);
    if (lidas.value.length === 0) return minhas;
    minhas.push(...lidas.value.filter((linha) => CLIENTES.includes(linha.clienteId)));
  }
}

const cnpjs: Record<string, string> = {};

beforeAll(async () => {
  for (const [id, regime] of [
    [semResponsavelNoSn, "simples_nacional"],
    [foraDoSn, "lucro_presumido"],
  ]) {
    cnpjs[id] = cnpj();
    const { error } = await servico
      .from("clientes")
      .insert({ id, empresa: `Sem Responsável ${marca} ${regime}`, cnpj: cnpjs[id], regime });
    if (error) throw new Error(error.message);
  }
  const auditoria = ["2026-01-01T00:00:00Z", "2026-02-01T00:00:00Z"].map((criado_em) => ({
    id: crypto.randomUUID(),
    ator: ADMIN_ID,
    setor: "rh",
    acao: "cliente.remover-responsavel",
    alvo: cnpjs[foraDoSn],
    resultado: "sucesso",
    criado_em,
  }));
  const { error } = await servico.from("registros_auditoria").insert(auditoria);
  if (error) throw new Error(error.message);
});

afterAll(async () => {
  await servico.from("clientes").delete().in("id", CLIENTES);
});

describe("carteira sem Responsável (integração)", () => {
  it("no SN só entram os Regimes SN e MEI; no RH, qualquer Regime", async () => {
    const admin = await comoAdmin();

    expect((await minhasLinhas(admin, "simples_nacional")).map((l) => l.clienteId)).toEqual([
      semResponsavelNoSn,
    ]);
    expect((await minhasLinhas(admin, "rh")).map((l) => l.clienteId).sort()).toEqual(
      [...CLIENTES].sort(),
    );
  });

  it("traz a data e o ator da última retirada no Setor, e vazios para quem nunca teve", async () => {
    const linhas = await minhasLinhas(await comoLiderRh(), "rh");
    const porId = Object.fromEntries(linhas.map((linha) => [linha.clienteId, linha]));

    expect(porId[foraDoSn]).toMatchObject({
      semResponsavelDesde: "2026-02-01T00:00:00+00:00",
      retiradoPorId: ADMIN_ID,
    });
    expect(porId[semResponsavelNoSn]).toMatchObject({
      semResponsavelDesde: null,
      retiradoPorId: null,
    });
  });

  it("a contagem bate com os vínculos: cai quando o Cliente ganha Responsável", async () => {
    const gateway = new SupabaseCarteiraSemResponsavelGateway(await comoLiderRh());
    const antes = await gateway.contar("rh");
    const { error } = await servico.from("cliente_responsaveis").insert({
      cliente_id: semResponsavelNoSn,
      setor: "rh",
      responsavel_id: await idDe("funcionario2.rh@rigonicontabil.local"),
    });
    expect(error).toBeNull();

    const depois = await gateway.contar("rh");

    expect(antes.ok && depois.ok && antes.value - depois.value).toBe(1);
    await servico.from("cliente_responsaveis").delete().eq("cliente_id", semResponsavelNoSn);
  });

  it("diz em quais Setores o Cliente está sem Responsável, só os que o ator pode ver", async () => {
    const doAdmin = new SupabaseCarteiraSemResponsavelGateway(await comoAdmin());
    const doLider = new SupabaseCarteiraSemResponsavelGateway(await comoLiderRh());

    const paraAdmin = await doAdmin.setoresDoCliente(foraDoSn);
    const slugs = paraAdmin.ok ? paraAdmin.value : [];

    expect(slugs).toContain("rh");
    expect(slugs).toContain("contabil");
    expect(slugs).not.toContain("simples_nacional");
    expect(slugs).not.toContain("administrativo");
    expect(slugs).not.toContain("recepcao");
    expect(await doLider.setoresDoCliente(foraDoSn)).toEqual({ ok: true, value: ["rh"] });
  });

  it("Funcionário e Líder de outro Setor não leem; anônimo nada", async () => {
    const funcionario = new SupabaseCarteiraSemResponsavelGateway(await comoFuncionario());
    const lider = new SupabaseCarteiraSemResponsavelGateway(await comoLiderRh());
    const anonimo = createClient(SUPABASE_URL, ANON_KEY);

    for (const resultado of [
      await funcionario.contar("simples_nacional"),
      await funcionario.listarPagina("simples_nacional", 1, 10),
      await lider.contar("simples_nacional"),
    ]) {
      expect(!resultado.ok && resultado.error.code).toBe("FORBIDDEN");
    }
    expect(await funcionario.setoresDoCliente(foraDoSn)).toEqual({ ok: true, value: [] });
    expect((await anonimo.rpc("contar_sem_responsavel", { p_setor: "rh" })).error).not.toBeNull();
    expect((await anonimo.rpc("nomes_de_atores", { p_ids: [ADMIN_ID] })).error).not.toBeNull();
    expect(
      (await (await comoAdmin()).rpc("clientes_sem_responsavel", { p_setor: "rh" })).error,
    ).not.toBeNull();
  });

  it("o Líder resolve o nome de um ator de outro Setor", async () => {
    const nomes = await new SupabaseUsuarioRepository(await comoLiderRh()).listarNomesPorIds([
      ADMIN_ID,
    ]);

    expect(nomes.ok && nomes.value.get(ADMIN_ID)).toBe("Admin de Teste");
  });

  it("o Líder não resolve o nome de quem é de outro Setor, e o Funcionário não resolve nenhum", async () => {
    const liderSn = await idDe("lider.sn@rigonicontabil.local");
    const liderRh = await idDe("lider.rh@rigonicontabil.local");

    const doLider = await new SupabaseUsuarioRepository(await comoLiderRh()).listarNomesPorIds([
      liderSn,
      liderRh,
    ]);
    const doFuncionario = await new SupabaseUsuarioRepository(
      await comoFuncionario(),
    ).listarNomesPorIds([liderRh, ADMIN_ID]);

    expect(doLider.ok && [...doLider.value.keys()]).toEqual([liderRh]);
    expect(doFuncionario.ok && doFuncionario.value.size).toBe(0);
  });

  it("a página tem teto: tamanho negativo ou enorme não estoura nem lê a carteira toda", async () => {
    const admin = await comoAdmin();

    for (const p_tamanho of [-5, 0, 100000]) {
      const { data, error } = await admin.rpc("pagina_sem_responsavel", {
        p_setor: "rh",
        p_pagina: 1,
        p_tamanho,
      });
      expect(error).toBeNull();
      expect((data as unknown[]).length).toBeLessThanOrEqual(100);
    }
  });
});

async function idDe(email: string): Promise<string> {
  const { data, error } = await servico.from("perfis").select("id").eq("email", email).single();
  if (error) throw new Error(error.message);
  return data.id as string;
}
