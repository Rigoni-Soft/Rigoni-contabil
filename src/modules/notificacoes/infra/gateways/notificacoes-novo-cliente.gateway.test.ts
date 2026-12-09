import { REGIMES } from "@/shared/kernel/regimes";

import { criarAdminLocal } from "../../../../../test-support/admin-supabase-local";
import {
  criarClienteDeTeste,
  removerClientesDeTeste,
} from "../../../../../test-support/clientes-de-teste";

const SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU";

const servico = criarAdminLocal(SERVICE_KEY);

const ADMIN_ID = "11111111-1111-1111-1111-111111111111";
const CNPJ = "11222333000181";
const CNPJS = [CNPJ];

type Perfil = { papel: string; setor: string };

// Líder de cada Setor por conta de teste: o seed só traz Líder em SN, Contábil e RH.
const LIDER_SN = "88888888-8888-8888-8888-888888888888";
const LIDER_CONTABIL = "44444444-4444-4444-4444-444444444444";
const LIDER_RH = "cccccccc-cccc-cccc-cccc-cccccccccccc";
const LIDER_FINANCEIRO = "33333333-3333-3333-3333-333333333333";
const LIDER_ADMINISTRATIVO = "ffffffff-ffff-ffff-ffff-ffffffffffff";
const LIDER_SOCIETARIO = "55555555-5555-5555-5555-555555555555";
const LIDER_CONDOMINIOS = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
const LIDER_TRIBUTARIO = "99999999-9999-9999-9999-999999999999";
const LIDER_RECEPCAO = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
const FUNCIONARIO_RH = "dddddddd-dddd-dddd-dddd-dddddddddddd";

const SETOR_DO_LIDER: Record<string, string> = {
  [LIDER_SN]: "simples_nacional",
  [LIDER_CONTABIL]: "contabil",
  [LIDER_RH]: "rh",
  [LIDER_FINANCEIRO]: "financeiro",
  [LIDER_ADMINISTRATIVO]: "administrativo",
  [LIDER_SOCIETARIO]: "societario",
  [LIDER_CONDOMINIOS]: "condominios",
  [LIDER_TRIBUTARIO]: "tributario",
  [LIDER_RECEPCAO]: "recepcao",
};
const LIDERES_DOS_SEIS = [
  LIDER_RH,
  LIDER_CONTABIL,
  LIDER_SOCIETARIO,
  LIDER_CONDOMINIOS,
  LIDER_FINANCEIRO,
  LIDER_ADMINISTRATIVO,
];

const originais = new Map<string, Perfil>();

async function lerPerfil(id: string): Promise<Perfil> {
  const { data, error } = await servico.from("perfis").select("papel, setor").eq("id", id).single();
  if (error) throw new Error(error.message);
  return data as Perfil;
}

async function atualizarPerfil(id: string, campos: Record<string, unknown>) {
  const { error } = await servico.from("perfis").update(campos).eq("id", id);
  if (error) throw new Error(error.message);
}

async function notificacoesDoCliente(clienteId: string) {
  const { data, error } = await servico
    .from("notificacoes")
    .select("destinatario_id, tipo, regime, setor")
    .eq("cliente_id", clienteId);
  if (error) throw new Error(error.message);
  return data ?? [];
}

async function destinatarios(clienteId: string): Promise<string[]> {
  return (await notificacoesDoCliente(clienteId)).map((n) => n.destinatario_id).sort();
}

beforeAll(async () => {
  await removerClientesDeTeste(CNPJS);
  for (const id of Object.keys(SETOR_DO_LIDER)) originais.set(id, await lerPerfil(id));
  for (const id of [
    LIDER_FINANCEIRO,
    LIDER_ADMINISTRATIVO,
    LIDER_SOCIETARIO,
    LIDER_CONDOMINIOS,
    LIDER_TRIBUTARIO,
    LIDER_RECEPCAO,
  ]) {
    await atualizarPerfil(id, { papel: "lider_setor", setor: SETOR_DO_LIDER[id] });
  }
});
afterEach(() => removerClientesDeTeste(CNPJS));
afterAll(async () => {
  await removerClientesDeTeste(CNPJS);
  for (const id of Object.keys(SETOR_DO_LIDER)) {
    await atualizarPerfil(id, originais.get(id) as Perfil);
  }
});

describe("Novo cliente notifica o Líder do Regime e os seis Setores (#445)", () => {
  it.each([
    ["simples_nacional", LIDER_SN],
    ["mei", LIDER_SN],
    ["lucro_presumido", LIDER_TRIBUTARIO],
    ["lucro_real", LIDER_TRIBUTARIO],
  ])(
    "%s: Líder do Setor do Regime e os seis Setores, com Regime e Setor",
    async (regime, lider) => {
      const clienteId = await criarClienteDeTeste(CNPJ, regime);

      expect(await destinatarios(clienteId)).toEqual([lider, ...LIDERES_DOS_SEIS].sort());
      for (const n of await notificacoesDoCliente(clienteId)) {
        expect(n.tipo).toBe("novo_cliente");
        expect(n.regime).toBe(regime);
        expect(n.setor).toBe(SETOR_DO_LIDER[n.destinatario_id]);
      }
    },
  );

  it("Tributário não recebe SN/MEI e SN não recebe Lucro Presumido/Real", async () => {
    const sn = await criarClienteDeTeste(CNPJ, "simples_nacional");
    expect(await destinatarios(sn)).not.toContain(LIDER_TRIBUTARIO);
    await removerClientesDeTeste(CNPJS);

    const lucro = await criarClienteDeTeste(CNPJ, "lucro_real");
    expect(await destinatarios(lucro)).not.toContain(LIDER_SN);
  });

  it("Recepção, Funcionário e Admin não recebem", async () => {
    const clienteId = await criarClienteDeTeste(CNPJ, "simples_nacional");

    const recebem = await destinatarios(clienteId);

    expect(recebem).not.toContain(LIDER_RECEPCAO);
    expect(recebem).not.toContain(FUNCIONARIO_RH);
    expect(recebem).not.toContain(ADMIN_ID);
  });

  it("Setor sem Líder ativo não gera notificação, e Líder que chega depois não recebe retroativo", async () => {
    await atualizarPerfil(LIDER_FINANCEIRO, { papel: "funcionario" });
    try {
      const clienteId = await criarClienteDeTeste(CNPJ, "simples_nacional");
      expect(await destinatarios(clienteId)).not.toContain(LIDER_FINANCEIRO);

      await atualizarPerfil(LIDER_FINANCEIRO, { papel: "lider_setor" });

      expect(await destinatarios(clienteId)).not.toContain(LIDER_FINANCEIRO);
    } finally {
      await atualizarPerfil(LIDER_FINANCEIRO, { papel: "lider_setor" });
    }
  });

  it("todo valor do Regime tem Setor responsável", async () => {
    const { data: mapa, error } = await servico.from("regime_setor").select("regime");
    if (error) throw new Error(error.message);

    expect((mapa ?? []).map((m) => m.regime).sort()).toEqual([...REGIMES].sort());
  });
});
