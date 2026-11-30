import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import { makeListarSetores } from "@/main/setores.factory";
import { makeObterSessao } from "@/main/usuarios.factory";

export async function carregarSessao() {
  const obterSessao = await makeObterSessao();
  return obterSessao.execute();
}

/** A lista de Setores é lida uma vez por requisição e repassada às telas por props. */
export const carregarSetores = cache(async () => {
  const listarSetores = await makeListarSetores();
  return listarSetores.execute();
});

export function validarSessao<T extends { precisaTrocarSenha: boolean }>(
  sessao: T | null | undefined,
): T {
  if (!sessao) redirect("/login");
  if (sessao.precisaTrocarSenha) redirect("/trocar-senha");
  return sessao;
}

export async function exigirSessao() {
  const sessao = validarSessao(await carregarSessao());
  const setores = await carregarSetores();
  return {
    ...sessao,
    setorEhRecepcao: setores.ok && setores.value.recepcao === sessao.setor,
  };
}

/** Setores que o usuário acessa: o Admin vê todos os ativos; os demais, o próprio Setor. */
export async function carregarSetoresDaNavegacao() {
  const [sessao, listados] = await Promise.all([carregarSessao(), carregarSetores()]);
  if (!sessao || !listados.ok) return [];
  return listados.value.ativos
    .filter((setor) => sessao.papel === "admin" || setor.slug === sessao.setor)
    .map(({ slug, nome }) => ({ slug, nome }));
}
