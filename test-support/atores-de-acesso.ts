import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { criarAdminLocal } from "./admin-supabase-local";
import type { CasoDeAcesso } from "./casos-de-acesso-ao-cliente";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";

export const adminDoBanco = () => criarAdminLocal(process.env.SUPABASE_SERVICE_ROLE_KEY ?? "");

const senhaDe = (papel: string) =>
  ({ admin: "admin123", lider_setor: "lider123" })[papel] ?? "func123";

export async function entrarComoAtor({ email, ator }: CasoDeAcesso): Promise<SupabaseClient> {
  const supabase = createClient(SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "", {
    auth: { persistSession: false },
  });
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password: senhaDe(ator.papel),
  });
  if (error) throw new Error(`Falha ao autenticar ${email}: ${error.message}`);
  return supabase;
}

/** O seed não tem Líder da Recepção: cria o do caso e devolve o id para a suíte remover. */
export async function criarAtorForaDoSeed({ nome, email, ator }: CasoDeAcesso): Promise<string> {
  const admin = adminDoBanco();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: senhaDe(ator.papel),
    email_confirm: true,
  });
  if (error || !data.user) throw new Error(`Falha ao criar ${email}: ${error?.message}`);
  const perfil = await admin.from("perfis").insert({
    id: data.user.id,
    nome,
    email,
    papel: ator.papel,
    setor: ator.setor,
    senha_trocada_em: new Date().toISOString(),
  });
  if (perfil.error) throw new Error(`Falha ao salvar o perfil: ${perfil.error.message}`);
  return data.user.id;
}

export async function removerAtorForaDoSeed(email: string): Promise<void> {
  const admin = adminDoBanco();
  const { data } = await admin.from("perfis").select("id").eq("email", email);
  for (const { id } of data ?? []) await admin.auth.admin.deleteUser(id as string);
}

/** Torna o ator do caso Responsável pelo Cliente no próprio Setor. */
export async function atribuirComoResponsavel(
  clienteId: string,
  { email, ator }: CasoDeAcesso,
): Promise<void> {
  const admin = adminDoBanco();
  const perfil = await admin.from("perfis").select("id").eq("email", email).single();
  if (perfil.error) throw new Error(`Perfil ausente: ${email}`);
  const { error } = await admin
    .from("cliente_responsaveis")
    .upsert(
      { cliente_id: clienteId, setor: ator.setor, responsavel_id: perfil.data.id },
      { onConflict: "cliente_id,setor" },
    );
  if (error) throw new Error(`Falha ao atribuir Responsável: ${error.message}`);
}
