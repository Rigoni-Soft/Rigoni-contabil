import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import { makeListarSetores } from "@/main/setores.factory";
import { makeObterSessao } from "@/main/usuarios.factory";
import { rotuloDoSetor } from "@/shared/kernel/setores";

/** A lista de Setores é lida uma vez por requisição e repassada às telas por props. */
export const carregarSetores = cache(async () => {
  const listarSetores = await makeListarSetores();
  return listarSetores.execute();
});

/** Slug → nome de todos os Setores, inclusive inativos (histórico, alertas, auditoria). */
export async function carregarRotulosDeSetor(): Promise<Record<string, string>> {
  const listados = await carregarSetores();
  return listados.ok ? listados.value.rotulos : {};
}

export async function carregarSessao() {
  const [sessao, rotulos] = await Promise.all([
    makeObterSessao().then((obterSessao) => obterSessao.execute()),
    carregarRotulosDeSetor(),
  ]);
  return sessao && { ...sessao, setorRotulo: rotuloDoSetor(rotulos, sessao.setor) };
}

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

/** Todos os Setores, inclusive inativos, por nome: o filtro do histórico de auditoria. */
export async function carregarSetoresDoFiltro() {
  const rotulos = await carregarRotulosDeSetor();
  return Object.entries(rotulos)
    .map(([slug, nome]) => ({ slug, nome }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" }));
}

/** Setores ativos por nome, para escolher no atendimento (Admin) e no cadastro de usuário. */
export async function carregarSetoresAtivos() {
  const listados = await carregarSetores();
  return listados.ok ? listados.value.ativos.map(({ slug, nome }) => ({ slug, nome })) : [];
}
