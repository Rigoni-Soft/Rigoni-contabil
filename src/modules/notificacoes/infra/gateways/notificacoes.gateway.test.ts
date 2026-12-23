import { createClient } from "@supabase/supabase-js";

import { criarAdminLocal } from "../../../../../test-support/admin-supabase-local";
import {
  criarClienteDeTeste,
  removerClientesDeTeste,
} from "../../../../../test-support/clientes-de-teste";
import { SupabaseNotificacoesGateway } from "./notificacoes.gateway";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU";
const CNPJ = "11222333000181";
const CNPJ_DO_SETOR_NOVO = "11444777000161";
const SETOR_NOVO = "setor_criado_492";
let clienteId: string;

let gateway: SupabaseNotificacoesGateway;

const EMAIL_DO_SETOR_NOVO = `lider-${SETOR_NOVO}@teste.local`;

async function removerSetorNovo() {
  const admin = criarAdminLocal(SERVICE_KEY);
  await removerClientesDeTeste([CNPJ_DO_SETOR_NOVO]);
  const { data } = await admin.from("perfis").select("id").eq("email", EMAIL_DO_SETOR_NOVO);
  for (const { id } of data ?? []) await admin.auth.admin.deleteUser(id);
  await admin.from("setores").delete().eq("slug", SETOR_NOVO);
}

beforeAll(async () => {
  await removerSetorNovo();
  await removerClientesDeTeste([CNPJ]);
  clienteId = await criarClienteDeTeste(CNPJ, "simples_nacional");
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const login = await supabase.auth.signInWithPassword({
    email: "lider.sn@rigonicontabil.local",
    password: "lider123",
  });
  if (login.error) throw new Error(login.error.message);
  gateway = new SupabaseNotificacoesGateway(supabase);
});

afterAll(async () => {
  await removerSetorNovo();
  await removerClientesDeTeste([CNPJ]);
});

describe("SupabaseNotificacoesGateway (#142, integração)", () => {
  it("lista mapeando a linha para o DTO, sem expor nomes de coluna do banco", async () => {
    const resultado = await gateway.listar(null, 31);

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.value).toContainEqual({
      id: expect.any(String),
      tipo: "novo_cliente",
      clienteId,
      fichaId: null,
      alteracaoId: null,
      alteracaoNumero: null,
      mensagem: null,
      regime: "simples_nacional",
      setor: "simples_nacional",
      dados: null,
      criadoEm: expect.any(String),
      vistoEm: null,
    });
  });

  it("aviso de nova alteração chega ao Líder com o id e o nº da alteração (#144)", async () => {
    const alteracaoId = crypto.randomUUID();
    const admin = criarAdminLocal(SERVICE_KEY);
    const { error } = await admin.from("cliente_alteracoes_contratuais").insert({
      id: alteracaoId,
      cliente_id: clienteId,
      numero: 4,
      data: "2025-03-10",
      arquivo_caminho: `${clienteId}/alteracoes-contratuais/4-a.pdf`,
    });
    if (error) throw new Error(error.message);

    const resultado = await gateway.listar(null, 31);

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.value).toContainEqual({
      id: expect.any(String),
      tipo: "nova_alteracao",
      clienteId,
      fichaId: null,
      alteracaoId,
      alteracaoNumero: 4,
      mensagem: null,
      regime: null,
      setor: null,
      dados: null,
      criadoEm: expect.any(String),
      vistoEm: null,
    });
  });

  it("Setor criado depois pelo ADM também recebe o Novo cliente (#492)", async () => {
    const admin = criarAdminLocal(SERVICE_KEY);
    const email = EMAIL_DO_SETOR_NOVO;
    const usuario = await admin.auth.admin.createUser({
      email,
      password: "lider123",
      email_confirm: true,
    });
    if (usuario.error) throw new Error(usuario.error.message);
    const id = usuario.data.user.id;
    const gravacoes = [
      await admin.from("setores").insert({ slug: SETOR_NOVO, nome: "Setor Criado 492" }),
      await admin.from("perfis").insert({
        id,
        nome: "Líder do Setor novo",
        email,
        papel: "lider_setor",
        setor: SETOR_NOVO,
        senha_trocada_em: new Date().toISOString(),
      }),
    ];
    const falha = gravacoes.find(({ error }) => error);
    if (falha?.error) throw new Error(falha.error.message);
    await criarClienteDeTeste(CNPJ_DO_SETOR_NOVO, "lucro_presumido");

    const { data, error } = await admin
      .from("notificacoes")
      .select("tipo, setor")
      .eq("destinatario_id", id);
    if (error) throw new Error(error.message);

    expect(data).toEqual([{ tipo: "novo_cliente", setor: SETOR_NOVO }]);
  });

  it("conta os não vistos e marca como visto", async () => {
    const antes = await gateway.contarNaoVistas();
    const lista = await gateway.listar(null, 31);
    if (!antes.ok || !lista.ok) throw new Error("setup inválido");
    const alvo = lista.value.find((a) => a.clienteId === clienteId);
    if (!alvo) throw new Error("aviso do cenário não encontrado");

    const marcado = await gateway.marcarVista(alvo.id);
    const depois = await gateway.contarNaoVistas();

    expect(marcado.ok).toBe(true);
    expect(depois).toEqual({ ok: true, value: antes.value - 1 });
  });
});
