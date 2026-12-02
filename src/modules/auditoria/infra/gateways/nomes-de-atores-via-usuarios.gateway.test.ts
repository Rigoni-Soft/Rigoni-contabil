import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { ResolverNomesDeAtores } from "@/modules/usuarios/application/use-cases/resolver-nomes-de-atores.use-case";
import { SupabaseUsuarioRepository } from "@/modules/usuarios/infra/repositories/usuario.repository";
import { ATOR_DE_SISTEMA_ID } from "@/shared/kernel/ator-de-sistema";

import { criarAdminLocal } from "../../../../../test-support/admin-supabase-local";
import { NomesDeAtoresViaUsuariosGateway } from "./nomes-de-atores-via-usuarios.gateway";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU";

const ADMIN_ID = "11111111-1111-1111-1111-111111111111";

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
  const email = `nomes-${crypto.randomUUID()}@rigonicontabil.local`;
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

describe("NomesDeAtoresViaUsuariosGateway (integração)", () => {
  it("resolve pelo módulo usuarios: ativo, desativado, sistema e ausente", async () => {
    const nomeDoDesativado = `Desativado ${crypto.randomUUID().slice(0, 8)}`;
    const desativado = await criarPerfilDesativado(nomeDoDesativado);
    const ausente = crypto.randomUUID();
    const gateway = new NomesDeAtoresViaUsuariosGateway(
      new ResolverNomesDeAtores(new SupabaseUsuarioRepository(await comoAdmin())),
    );

    const resultado = await gateway.resolver([ADMIN_ID, desativado, ATOR_DE_SISTEMA_ID, ausente]);

    expect(resultado).toEqual({
      ok: true,
      value: {
        [ADMIN_ID]: "Admin de Teste",
        [desativado]: nomeDoDesativado,
        [ATOR_DE_SISTEMA_ID]: "Sistema",
        [ausente]: "Usuário removido",
      },
    });
  });
});
