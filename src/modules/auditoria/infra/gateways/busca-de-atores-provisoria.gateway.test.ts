import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { criarAdminLocal } from "../../../../../test-support/admin-supabase-local";
import { BuscaDeAtoresProvisoriaGateway } from "./busca-de-atores-provisoria.gateway";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU";

async function comoAdmin(): Promise<SupabaseClient> {
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { error } = await supabase.auth.signInWithPassword({
    email: "admin@rigonicontabil.local",
    password: "admin123",
  });
  if (error) throw new Error(`Falha ao autenticar o admin do seed: ${error.message}`);
  return supabase;
}

async function criarPerfilDesativado(nome: string): Promise<string> {
  const servico = criarAdminLocal(SERVICE_ROLE_KEY);
  const email = `busca-${crypto.randomUUID()}@rigonicontabil.local`;
  const { data, error } = await servico.auth.admin.createUser({
    email,
    password: "senha-de-teste-123",
    email_confirm: true,
  });
  if (error || !data.user) throw new Error(`Falha ao criar conta de teste: ${error?.message}`);
  const { error: erroPerfil } = await servico.from("perfis").insert({
    id: data.user.id,
    nome,
    email,
    papel: "funcionario",
    setor: "contabil",
    desativado_em: new Date().toISOString(),
  });
  if (erroPerfil) throw new Error(`Falha ao salvar perfil de teste: ${erroPerfil.message}`);
  return data.user.id;
}

describe("BuscaDeAtoresProvisoriaGateway (integração)", () => {
  it("acha usuário desativado sem acento, sem caixa e em qualquer ordem, com setor e papel e sem e-mail", async () => {
    const marca = crypto.randomUUID().replaceAll("-", "").slice(0, 10);
    const id = await criarPerfilDesativado(`Conceição ${marca} Álvares`);
    const gateway = new BuscaDeAtoresProvisoriaGateway(await comoAdmin());

    const resultado = await gateway.buscar(`ALVARES conceicao ${marca}`);

    expect(resultado).toEqual({
      ok: true,
      value: [{ id, nome: `Conceição ${marca} Álvares`, setor: "contabil", papel: "funcionario" }],
    });
  });

  it("leitura recusada pelo banco devolve mensagem genérica e registra o detalhe", async () => {
    const registro = jest.spyOn(console, "error").mockImplementation(() => {});
    const gateway = new BuscaDeAtoresProvisoriaGateway(
      createClient(SUPABASE_URL, SUPABASE_ANON_KEY),
    );

    const resultado = await gateway.buscar("ana");

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) {
      expect(resultado.error.code).toBe("CONSULTA_ERROR");
      expect(resultado.error.message).toBe("Falha ao buscar atores.");
    }
    expect(registro.mock.calls).toEqual([
      ["Falha ao buscar atores:", expect.stringContaining("permission denied")],
    ]);
    registro.mockRestore();
  });

  it("termo sem correspondência devolve lista vazia", async () => {
    const gateway = new BuscaDeAtoresProvisoriaGateway(await comoAdmin());

    const resultado = await gateway.buscar(`zzz${crypto.randomUUID()}`);

    expect(resultado).toEqual({ ok: true, value: [] });
  });
});
