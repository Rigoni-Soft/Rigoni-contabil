import type { adminLocal } from "./admin-local";

type NovoUsuario = { nome: string; email: string; papel: string; setor: string };

export const SENHA_DE_TESTE = "func123";

export async function criarUsuario(
  admin: ReturnType<typeof adminLocal>,
  { nome, email, papel, setor }: NovoUsuario,
): Promise<string> {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: SENHA_DE_TESTE,
    email_confirm: true,
  });
  if (error) throw error;
  const id = data.user.id;
  const perfil = await admin.from("perfis").insert({
    id,
    nome,
    email,
    papel,
    setor,
    senha_trocada_em: new Date().toISOString(),
  });
  if (perfil.error) {
    await admin.auth.admin.deleteUser(id);
    throw perfil.error;
  }
  return id;
}
