import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import {
  makeListarSetores,
  makeListarSetoresDaNavegacao,
  makeSetorEhRecepcao,
} from "@/main/setores.factory";
import { makeObterSessao } from "@/main/usuarios.factory";
import { rotuloDoSetor } from "@/shared/kernel/setores";

const carregarSetores = cache(async () => (await makeListarSetores()).execute());

export async function carregarRotulosDeSetor(): Promise<Record<string, string>> {
  const listados = await carregarSetores();
  return listados.ok ? listados.value.rotulos : {};
}

export const carregarSessao = cache(async () => {
  const sessao = await makeObterSessao().then((obterSessao) => obterSessao.execute());
  if (!sessao) return null;
  const rotulos = await carregarRotulosDeSetor();
  return { ...sessao, setorRotulo: rotuloDoSetor(rotulos, sessao.setor) };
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
  const setorEhRecepcao = makeSetorEhRecepcao({ execute: carregarSetores });
  return { ...sessao, setorEhRecepcao: await setorEhRecepcao.execute(sessao.setor) };
}

export async function carregarSetoresDaNavegacao() {
  const sessao = await carregarSessao();
  if (!sessao) return [];
  return makeListarSetoresDaNavegacao({ execute: carregarSetores }).execute(sessao);
}

export async function carregarSetoresDoFiltro() {
  const rotulos = await carregarRotulosDeSetor();
  return Object.entries(rotulos)
    .map(([slug, nome]) => ({ slug, nome }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" }));
}

export async function carregarSetoresAtivos() {
  const listados = await carregarSetores();
  return listados.ok ? listados.value.ativos.map(({ slug, nome }) => ({ slug, nome })) : [];
}
