import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { criarAdminLocal, URL_LOCAL } from "./admin-supabase-local";
import { CASOS_DE_ACESSO, type CasoDeAcesso } from "./casos-de-acesso-ao-cliente";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? URL_LOCAL;
type AtorDeTeste = Omit<CasoDeAcesso, "pode">;

const foraDoSeed = (casos: readonly AtorDeTeste[]) =>
  casos.filter(({ email }) => email.startsWith("teste-"));

export const adminDoBanco = () => criarAdminLocal(process.env.SUPABASE_SERVICE_ROLE_KEY ?? "");

const senhaDe = (papel: string) =>
  ({ admin: "admin123", lider_setor: "lider123" })[papel] ?? "func123";

export async function entrarComoAtor({ email, ator }: AtorDeTeste): Promise<SupabaseClient> {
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

async function apagarUsuario(id: string): Promise<void> {
  const { error } = await adminDoBanco().auth.admin.deleteUser(id);
  if (error) throw new Error(`Falha ao apagar o usuário ${id}: ${error.message}`);
}

async function criarAtorForaDoSeed({ nome, email, ator }: AtorDeTeste): Promise<void> {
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
  if (perfil.error) {
    await apagarUsuario(data.user.id);
    throw new Error(`Falha ao salvar o perfil: ${perfil.error.message}`);
  }
}

async function removerAtorForaDoSeed(email: string): Promise<void> {
  const { data, error } = await adminDoBanco().from("perfis").select("id").eq("email", email);
  if (error) throw new Error(`Falha ao buscar ${email}: ${error.message}`);
  for (const { id } of data) await apagarUsuario(id as string);
}

export async function prepararAtores(
  casos: readonly AtorDeTeste[] = CASOS_DE_ACESSO,
): Promise<void> {
  for (const caso of foraDoSeed(casos)) {
    await removerAtorForaDoSeed(caso.email);
    await criarAtorForaDoSeed(caso);
  }
}

export async function removerAtores(
  casos: readonly AtorDeTeste[] = CASOS_DE_ACESSO,
): Promise<void> {
  for (const caso of foraDoSeed(casos)) await removerAtorForaDoSeed(caso.email);
}

export async function atribuirResponsaveis(
  clienteId: string,
  casos: readonly AtorDeTeste[] = CASOS_DE_ACESSO,
): Promise<void> {
  for (const caso of casos.filter(({ responsavel }) => responsavel)) {
    await atribuirResponsavel(clienteId, caso);
  }
}

async function mudarDeSetor(perfilId: string, setor: string): Promise<void> {
  const { error } = await adminDoBanco().from("perfis").update({ setor }).eq("id", perfilId);
  if (error) throw new Error(`Falha ao mudar de Setor: ${error.message}`);
}

async function atribuirResponsavel(
  clienteId: string,
  { email, ator, setorAnterior }: AtorDeTeste,
): Promise<void> {
  const admin = adminDoBanco();
  const perfil = await admin.from("perfis").select("id").eq("email", email).single();
  if (perfil.error) throw new Error(`Perfil ausente: ${email}`);
  const setor = setorAnterior ?? ator.setor;
  if (setorAnterior) await mudarDeSetor(perfil.data.id, setorAnterior);
  const { error } = await admin
    .from("cliente_responsaveis")
    .upsert(
      { cliente_id: clienteId, setor, responsavel_id: perfil.data.id },
      { onConflict: "cliente_id,setor" },
    );
  if (error) throw new Error(`Falha ao atribuir Responsável: ${error.message}`);
  if (setorAnterior) await mudarDeSetor(perfil.data.id, ator.setor);
}
