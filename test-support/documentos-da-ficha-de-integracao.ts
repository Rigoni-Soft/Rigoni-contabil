import type { SupabaseClient } from "@supabase/supabase-js";

import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import { SupabaseFichaRepository } from "@/modules/fichas/infra/repositories/ficha.repository";

import { adminDoBanco, entrarComoAtor } from "./atores-de-acesso";
import { CASOS_DA_FICHA, type CasoDaFicha } from "./casos-de-acesso-da-ficha";

export const caso = (nome: string): CasoDaFicha => {
  const encontrado = CASOS_DA_FICHA.find((item) => item.nome === nome && !item.delegado);
  if (!encontrado) throw new Error(`Caso desconhecido: ${nome}`);
  return encontrado;
};

export const arquivoDeIntegracao = (
  nome = "rg.pdf",
  tipo = "application/pdf",
  bytes = 2048,
): File => new File([new Uint8Array(bytes)], nome, { type: tipo });

export const idsDeFichaCriados: string[] = [];

export async function criarFichaDeIntegracao(
  tipo: string,
  socios: unknown[] = [],
): Promise<string> {
  const id = crypto.randomUUID();
  idsDeFichaCriados.push(id);
  const ficha = Ficha.builder().comId(id).comTipo(tipo).comCriadaPor("qualquer").build();
  if (!ficha.ok) throw new Error(ficha.error.message);
  const repositorio = new SupabaseFichaRepository(await entrarComoAtor(caso("Líder do ADM")));
  const criada = await repositorio.criar(ficha.value);
  if (!criada.ok) throw new Error(criada.error.message);
  await repositorio.salvarPasso(id, "socios", { socios });
  return id;
}

export function sessaoDoCaso(nome: string): SessaoPort {
  const { ator } = caso(nome);
  return {
    usuarioAtual: async () => ({ id: "ator-de-teste", papel: ator.papel, setor: ator.setor }),
  };
}

export async function limparFichasDeIntegracao(): Promise<void> {
  const admin = adminDoBanco();
  const { data } = await admin
    .from("ficha_documentos")
    .select("caminho")
    .in("ficha_id", idsDeFichaCriados);
  const caminhos = (data ?? []).map((linha) => String(linha.caminho));
  if (caminhos.length > 0) await admin.storage.from("fichas").remove(caminhos);
  await admin.from("fichas").delete().in("id", idsDeFichaCriados);
  await admin.from("registros_auditoria").delete().in("alvo", idsDeFichaCriados);
}

export async function clienteDoCaso(nome: string): Promise<SupabaseClient> {
  return entrarComoAtor(caso(nome));
}
