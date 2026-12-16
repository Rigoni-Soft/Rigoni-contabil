import "server-only";

import { makeLeitorDoCliente, makeListarDocumentosDoCliente } from "@/main/fichas.factory";
import type { DocumentoDoClienteDto } from "@/modules/fichas/application/dtos/ficha.dto";
import {
  sociosParaDocumento,
  type SocioParaDocumento,
} from "@/modules/fichas/presentation/view-models/ficha/documentos.presenter";
import {
  CATEGORIAS_DE_DOCUMENTO,
  podeAnexarDocumentoNaFicha,
} from "@/shared/kernel/documentos-da-ficha";
import { hojeIso } from "@/shared/kernel/mes-atual";

type Ator = Parameters<typeof podeAnexarDocumentoNaFicha>[0];

export type DocumentosDoClienteCarregados = {
  documentos: DocumentoDoClienteDto[];
  socios: SocioParaDocumento[];
  anexaveis: string[];
  proximoNumeroDeAlteracao: number | null;
  hoje: string;
};

export async function carregarDocumentosDoCliente(
  clienteId: string,
  ator: Ator,
): Promise<DocumentosDoClienteCarregados | null> {
  const listar = await makeListarDocumentosDoCliente();
  const lidos = await listar.execute(clienteId);
  if (!lidos.ok) return null;
  const anexaveis = CATEGORIAS_DE_DOCUMENTO.filter((categoria) =>
    podeAnexarDocumentoNaFicha(ator, categoria, "alteracao"),
  );
  const proximo = anexaveis.includes("alteracoes_contratuais")
    ? await listar.proximoNumeroDeAlteracao(clienteId)
    : null;
  const cliente = await (await makeLeitorDoCliente()).ler(clienteId);
  const listaDeSocios =
    cliente.ok && cliente.value && Array.isArray(cliente.value.dados.socios?.socios)
      ? (cliente.value.dados.socios.socios as { id: string; nome: string }[])
      : [];
  return {
    documentos: lidos.value,
    socios: sociosParaDocumento(listaDeSocios),
    anexaveis,
    proximoNumeroDeAlteracao: proximo?.ok ? proximo.value : null,
    hoje: hojeIso(),
  };
}
