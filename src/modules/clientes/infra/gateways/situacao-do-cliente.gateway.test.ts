import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { SupabaseClientesParaLembreteGateway } from "@/modules/atendimento/infra/gateways/supabase-clientes-para-lembrete.gateway";
import { SupabaseIdentificacaoContatoGateway } from "@/modules/atendimento/infra/gateways/supabase-identificacao-contato.gateway";

import { criarAdminLocal, URL_LOCAL } from "../../../../../test-support/admin-supabase-local";
import { exigirSupabaseLocal } from "../../../../../test-support/exigir-supabase-local";
import { SupabaseCarteiraDoSetorGateway } from "./carteira-do-setor.gateway";
import { SupabaseClienteQueryGateway } from "./cliente-query.gateway";
import { SupabaseCarteiraSemResponsavelGateway } from "./supabase-carteira-sem-responsavel.gateway";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? URL_LOCAL;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU";

exigirSupabaseLocal(SUPABASE_URL);

const servico = criarAdminLocal(SERVICE_KEY);
const marca = crypto.randomUUID().slice(0, 8);

const DIA_EM_MS = 86_400_000;
const dia = (deslocamento: number) =>
  new Date(Date.now() + deslocamento * DIA_EM_MS).toISOString().slice(0, 10);

type Situacao = "legado" | "comecaHoje" | "futuro" | "terminaHoje" | "encerrado";

const ids: Record<Situacao, string> = {
  legado: crypto.randomUUID(),
  comecaHoje: crypto.randomUUID(),
  futuro: crypto.randomUUID(),
  terminaHoje: crypto.randomUUID(),
  encerrado: crypto.randomUUID(),
};
const datas: Record<Situacao, { inicio: string | null; fim: string | null }> = {
  legado: { inicio: null, fim: null },
  comecaHoje: { inicio: dia(0), fim: null },
  futuro: { inicio: dia(10), fim: null },
  terminaHoje: { inicio: dia(-30), fim: dia(0) },
  encerrado: { inicio: dia(-30), fim: dia(-2) },
};
const SITUACOES = Object.keys(ids) as Situacao[];
const TODOS = Object.values(ids);
const ATIVOS = [ids.legado, ids.comecaHoje, ids.terminaHoje];
const NAO_ENCERRADOS = [...ATIVOS, ids.futuro];
const cnpjs: Record<string, string> = {};
const telefones: Record<string, string> = {};

const sorteio = () => String(Math.floor(Math.random() * 1e14)).padStart(14, "0");

async function comoAdmin(): Promise<SupabaseClient> {
  const supabase = createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false } });
  const { error } = await supabase.auth.signInWithPassword({
    email: "admin@rigonicontabil.local",
    password: "admin123",
  });
  if (error) throw new Error(`Falha ao autenticar o Admin: ${error.message}`);
  return supabase;
}

beforeAll(async () => {
  for (const situacao of SITUACOES) {
    const id = ids[situacao];
    cnpjs[id] = sorteio();
    telefones[id] = `5511${String(Math.floor(Math.random() * 1e9)).padStart(9, "9")}`;
    const { error } = await servico.from("clientes").insert({
      id,
      empresa: `Situação ${marca} ${situacao}`,
      cnpj: cnpjs[id],
      regime: "simples_nacional",
      data_inicio_responsabilidade: datas[situacao].inicio,
      data_fim_responsabilidade: datas[situacao].fim,
    });
    if (error) throw new Error(error.message);
    const operacional = await servico
      .from("cliente_cadastro_operacional_sn")
      .insert({ cliente_id: id });
    if (operacional.error) throw new Error(operacional.error.message);
    const contato = await servico.from("cliente_contatos").insert({
      id: crypto.randomUUID(),
      cliente_id: id,
      nome: `Contato ${situacao}`,
      telefone: telefones[id],
    });
    if (contato.error) throw new Error(contato.error.message);
  }
});

afterAll(async () => {
  await servico.from("clientes").delete().in("id", TODOS);
});

const dosMeus = (lidos: readonly string[]) => lidos.filter((id) => TODOS.includes(id)).sort();

describe("Cliente ativo pelas datas de início e fim (integração)", () => {
  it("a função do banco classifica cada caso, e o fim no próprio dia ainda é ativo", async () => {
    const { data, error } = await (
      await comoAdmin()
    )
      .from("clientes_basico")
      .select("id, situacao")
      .in("id", TODOS);

    expect(error).toBeNull();
    const porId = Object.fromEntries((data ?? []).map((l) => [l.id, l.situacao]));
    expect(porId).toEqual({
      [ids.legado]: "ativo",
      [ids.comecaHoje]: "ativo",
      [ids.futuro]: "a_iniciar",
      [ids.terminaHoje]: "ativo",
      [ids.encerrado]: "encerrado",
    });
  });

  it("a lista da carteira só traz o Cliente ativo (nem o futuro nem o encerrado)", async () => {
    const gateway = new SupabaseCarteiraDoSetorGateway(await comoAdmin());
    const lidas = await gateway.listar("simples_nacional");

    expect(lidas.ok).toBe(true);
    if (!lidas.ok) return;
    expect(dosMeus(lidas.value.map((l) => l.clienteId))).toEqual([...ATIVOS].sort());
  });

  it("a busca esconde o encerrado e marca o de início futuro", async () => {
    const gateway = new SupabaseClienteQueryGateway(await comoAdmin());
    const lidas = await gateway.buscarPorTermo(`Situação ${marca}`, false);

    expect(lidas.ok).toBe(true);
    if (!lidas.ok) return;
    expect(dosMeus(lidas.value.map((l) => l.id))).toEqual([...NAO_ENCERRADOS].sort());
    expect(lidas.value.find((l) => l.id === ids.futuro)).toMatchObject({
      situacao: "a_iniciar",
      iniciaEm: datas.futuro.inicio,
    });
  });

  it("o filtro de inativos traz só o encerrado, com a situação", async () => {
    const gateway = new SupabaseClienteQueryGateway(await comoAdmin());
    const lidas = await gateway.buscarPorTermo(`Situação ${marca}`, false, true);

    expect(lidas.ok).toBe(true);
    if (!lidas.ok) return;
    expect(dosMeus(lidas.value.map((l) => l.id))).toEqual([ids.encerrado]);
    expect(lidas.value[0].situacao).toBe("encerrado");
  });

  it("o resumo operacional (contagens) só conta o Cliente ativo", async () => {
    const gateway = new SupabaseClienteQueryGateway(await comoAdmin());
    const lidas = await gateway.listarResumoOperacional();

    expect(lidas.ok).toBe(true);
    if (!lidas.ok) return;
    expect(dosMeus(lidas.value.map((l) => l.clienteId))).toEqual([...ATIVOS].sort());
  });

  it("a fila de quem está sem Responsável esconde o futuro e o encerrado", async () => {
    const gateway = new SupabaseCarteiraSemResponsavelGateway(await comoAdmin());
    const naFila: string[] = [];
    for (let pagina = 1; ; pagina += 1) {
      const lidas = await gateway.listarPagina("simples_nacional", pagina, 100);
      if (!lidas.ok) throw new Error(lidas.error.message);
      if (lidas.value.length === 0) break;
      naFila.push(...lidas.value.map((l) => l.clienteId));
    }

    expect(dosMeus(naFila)).toEqual([...ATIVOS].sort());
  });

  it("os jobs de envio só enxergam o Cliente ativo: nem o futuro nem o encerrado", async () => {
    const gateway = new SupabaseClientesParaLembreteGateway(servico);
    const lidas = await gateway.listar();

    expect(lidas.ok).toBe(true);
    if (!lidas.ok) return;
    expect(dosMeus(lidas.value.map((l) => l.clienteId))).toEqual([...ATIVOS].sort());
  });

  it("a URA trata o contato e o CNPJ do futuro e do encerrado como não cadastrados", async () => {
    const gateway = new SupabaseIdentificacaoContatoGateway(servico);

    const cadastrados = await Promise.all(
      TODOS.map(async (id) => {
        const cnpj = await gateway.cnpjCadastrado(cnpjs[id]);
        const contato = await gateway.identificar(telefones[id]);
        return {
          id,
          cnpj: cnpj.ok && cnpj.value,
          contato: contato.ok && typeof contato.value === "object" && contato.value !== null,
        };
      }),
    );

    expect(
      cadastrados
        .filter((c) => c.cnpj)
        .map((c) => c.id)
        .sort(),
    ).toEqual([...ATIVOS].sort());
    expect(
      cadastrados
        .filter((c) => c.contato)
        .map((c) => c.id)
        .sort(),
    ).toEqual([...ATIVOS].sort());
  });
});
