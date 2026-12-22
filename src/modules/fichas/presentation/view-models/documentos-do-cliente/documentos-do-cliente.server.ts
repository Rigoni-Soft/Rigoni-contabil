import "server-only";

import { makeLeitorDoCliente, makeListarDocumentosDoCliente } from "@/main/fichas.factory";
import type { DocumentoDoClienteDto } from "@/modules/fichas/application/dtos/ficha.dto";
import {
  categoriasAnexaveis,
  sociosDoPasso,
  type SocioParaDocumento,
} from "@/modules/fichas/presentation/view-models/ficha/documentos.presenter";
import type { AtorDoAcesso } from "@/shared/kernel/acesso-ao-cliente";
import { hojeIso } from "@/shared/kernel/mes-atual";

export type DocumentosDoClienteCarregados = {
  documentos: DocumentoDoClienteDto[];
  socios: SocioParaDocumento[];
  anexaveis: string[];
  proximoNumeroDeAlteracao: number | null;
  hoje: string;
};

export async function carregarDocumentosDoCliente(
  clienteId: string,
  ator: AtorDoAcesso,
): Promise<DocumentosDoClienteCarregados | null> {
  const listar = await makeListarDocumentosDoCliente();
  const lidos = await listar.execute(clienteId);
  if (!lidos.ok) return null;
  const anexaveis = categoriasAnexaveis(ator);
  const proximo = anexaveis.includes("alteracoes_contratuais")
    ? await listar.proximoNumeroDeAlteracao(clienteId)
    : null;
  const cliente = await (await makeLeitorDoCliente()).ler(clienteId);
  return {
    documentos: lidos.value,
    socios: sociosDoPasso(cliente.ok ? cliente.value?.dados.socios?.socios : undefined),
    anexaveis,
    proximoNumeroDeAlteracao: proximo?.ok ? proximo.value : null,
    hoje: hojeIso(),
  };
}
