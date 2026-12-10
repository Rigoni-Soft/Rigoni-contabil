import { createClient } from "@supabase/supabase-js";

import { criarAdminLocal } from "../../../../../test-support/admin-supabase-local";
import {
  criarClienteDeTeste,
  removerClientesDeTeste,
} from "../../../../../test-support/clientes-de-teste";

const SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU";

const servico = criarAdminLocal(SERVICE_KEY);

const LIDER_SN_ID = "88888888-8888-8888-8888-888888888888";
const FUNCIONARIO_SN_ID = "22222222-2222-2222-2222-222222222222";
const FUNCIONARIO_RH_ID = "dddddddd-dddd-dddd-dddd-dddddddddddd";
const CNPJ = "42600007000181";

let clienteId: string;

async function notificar(parametros: Record<string, unknown>) {
  return servico.rpc("notificar", parametros);
}

async function destinatarios(tipo: string) {
  const { data, error } = await servico
    .from("notificacoes")
    .select("destinatario_id, mensagem")
    .eq("cliente_id", clienteId)
    .eq("tipo", tipo);
  if (error) throw new Error(error.message);
  return (data ?? []).map((linha) => linha.destinatario_id as string).sort();
}

async function limpar() {
  await servico.from("notificacoes").delete().eq("cliente_id", clienteId);
  await servico.from("cliente_responsaveis").delete().eq("cliente_id", clienteId);
}

beforeAll(async () => {
  await removerClientesDeTeste([CNPJ]);
  clienteId = await criarClienteDeTeste(CNPJ, "lucro_presumido");
  await limpar();
});

afterAll(async () => {
  await removerClientesDeTeste([CNPJ]);
});

beforeEach(async () => {
  await limpar();
  const { error } = await servico.from("cliente_responsaveis").insert({
    cliente_id: clienteId,
    setor: "simples_nacional",
    responsavel_id: FUNCIONARIO_SN_ID,
  });
  if (error) throw new Error(error.message);
});

describe("renome do sino", () => {
  it("a tabela agora é notificacoes, com a coluna de mensagem, e a antiga não existe", async () => {
    const nova = await servico.from("notificacoes").select("id, mensagem, cliente_id").limit(1);
    const antiga = await servico.from("avisos_cadastro").select("id").limit(1);

    expect(nova.error).toBeNull();
    expect(antiga.error).not.toBeNull();
  });

  it("os tipos novos existem e um tipo fora do domínio é recusado", async () => {
    for (const tipo of [
      "responsavel_atribuido",
      "responsavel_retirado",
      "resumo_de_atribuicao",
      "resumo_de_retirada",
    ]) {
      const { error } = await servico.from("notificacoes").insert({
        destinatario_id: LIDER_SN_ID,
        tipo,
        cliente_id: tipo.startsWith("resumo") ? null : clienteId,
        mensagem: "5 Clientes",
      });
      expect(error).toBeNull();
    }
    const invalido = await servico
      .from("notificacoes")
      .insert({ destinatario_id: LIDER_SN_ID, tipo: "inventado", cliente_id: clienteId });

    expect(invalido.error?.code).toBe("23514");
    await servico
      .from("notificacoes")
      .delete()
      .eq("destinatario_id", LIDER_SN_ID)
      .is("cliente_id", null);
  });

  it("só o resumo de lote pode não ter Cliente", async () => {
    const { error } = await servico
      .from("notificacoes")
      .insert({ destinatario_id: LIDER_SN_ID, tipo: "novo_cliente", cliente_id: null });

    expect(error?.code).toBe("23514");
  });
});

describe("notificar: o destinatário pela regra do tipo", () => {
  it("novo_cliente vai ao Líder do setor do Regime, e não ao Funcionário", async () => {
    await notificar({
      p_tipo: "novo_cliente",
      p_cliente_id: clienteId,
      p_regime: "simples_nacional",
    });

    const recebidos = await destinatarios("novo_cliente");
    expect(recebidos).toContain(LIDER_SN_ID);
    expect(recebidos).not.toContain(FUNCIONARIO_SN_ID);
  });

  it("nova_alteracao e sem_meio_de_envio vão ao Líder e ao Responsável do setor, sem repetir", async () => {
    await notificar({
      p_tipo: "nova_alteracao",
      p_cliente_id: clienteId,
      p_setor: "simples_nacional",
    });
    await notificar({
      p_tipo: "sem_meio_de_envio",
      p_cliente_id: clienteId,
      p_setor: "simples_nacional",
      p_mensagem: "Sem contato",
    });

    const esperado = [FUNCIONARIO_SN_ID, LIDER_SN_ID].sort();
    expect(await destinatarios("nova_alteracao")).toEqual(esperado);
    expect(await destinatarios("sem_meio_de_envio")).toEqual(esperado);
  });

  it("outro setor não recebe o que é do Simples Nacional", async () => {
    await notificar({ p_tipo: "nova_alteracao", p_cliente_id: clienteId, p_setor: "rh" });

    const recebidos = await destinatarios("nova_alteracao");
    expect(recebidos).not.toContain(LIDER_SN_ID);
    expect(recebidos).not.toContain(FUNCIONARIO_SN_ID);
    expect(recebidos).not.toContain(FUNCIONARIO_RH_ID);
  });

  it("responsavel_atribuido vai só ao Responsável; responsavel_retirado, ao Líder do setor", async () => {
    await notificar({
      p_tipo: "responsavel_atribuido",
      p_cliente_id: clienteId,
      p_setor: "simples_nacional",
    });
    await notificar({
      p_tipo: "responsavel_retirado",
      p_cliente_id: clienteId,
      p_setor: "simples_nacional",
    });

    expect(await destinatarios("responsavel_atribuido")).toEqual([FUNCIONARIO_SN_ID]);
    expect(await destinatarios("responsavel_retirado")).toEqual([LIDER_SN_ID]);
  });

  it("o resumo de lote vai ao destinatário informado, sem Cliente", async () => {
    await notificar({
      p_tipo: "resumo_de_atribuicao",
      p_destinatario_id: FUNCIONARIO_SN_ID,
      p_mensagem: "Você recebeu 3 Clientes",
    });

    const { data } = await servico
      .from("notificacoes")
      .select("destinatario_id, cliente_id, mensagem")
      .eq("tipo", "resumo_de_atribuicao")
      .eq("destinatario_id", FUNCIONARIO_SN_ID);
    expect(data).toEqual([
      {
        destinatario_id: FUNCIONARIO_SN_ID,
        cliente_id: null,
        mensagem: "Você recebeu 3 Clientes",
      },
    ]);
    await servico
      .from("notificacoes")
      .delete()
      .eq("tipo", "resumo_de_atribuicao")
      .eq("destinatario_id", FUNCIONARIO_SN_ID);
  });

  it("quem está desativado não recebe", async () => {
    await servico
      .from("perfis")
      .update({ desativado_em: new Date().toISOString() })
      .eq("id", FUNCIONARIO_SN_ID);
    try {
      await notificar({
        p_tipo: "responsavel_atribuido",
        p_cliente_id: clienteId,
        p_setor: "simples_nacional",
      });

      expect(await destinatarios("responsavel_atribuido")).toEqual([]);
    } finally {
      await servico.from("perfis").update({ desativado_em: null }).eq("id", FUNCIONARIO_SN_ID);
    }
  });

  it("tipo desconhecido é recusado, e novo_cliente sem Regime não vai ao Setor do Regime", async () => {
    const desconhecido = await notificar({ p_tipo: "inventado", p_cliente_id: clienteId });
    await notificar({ p_tipo: "novo_cliente", p_cliente_id: clienteId });

    expect(desconhecido.error?.code).toBe("22023");
    expect(await destinatarios("novo_cliente")).not.toContain(LIDER_SN_ID);
  });
});

describe("notificar: quem pode chamar", () => {
  it("só o service_role: authenticated e anon são negados", async () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
    const anon = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "", {
      auth: { persistSession: false },
    });
    const lider = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "", {
      auth: { persistSession: false },
    });
    await lider.auth.signInWithPassword({
      email: "lider.sn@rigonicontabil.local",
      password: "lider123",
    });
    const args = { p_tipo: "novo_cliente", p_cliente_id: clienteId, p_setor: "simples_nacional" };

    const comoAnon = await anon.rpc("notificar", args);
    const comoLider = await lider.rpc("notificar", args);

    expect(comoAnon.error?.code).toBe("42501");
    expect(comoLider.error?.code).toBe("42501");
  });
});
