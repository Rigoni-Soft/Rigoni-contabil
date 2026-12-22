"use client";

import { DocumentosDoCliente } from "@/presentation/components/organisms/documentos-do-cliente.component";
import type { DocumentoDoClienteDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { SocioParaDocumento } from "@/modules/fichas/presentation/view-models/ficha/documentos.presenter";

import { useDocumentosDoCliente } from "./use-documentos-do-cliente.hook";

type Props = {
  clienteId: string;
  documentos: DocumentoDoClienteDto[];
  socios: SocioParaDocumento[];
  anexaveis: string[];
  proximoNumeroDeAlteracao: number | null;
  hoje: string;
};

export function DocumentosDoClienteContainer(props: Props) {
  return <DocumentosDoCliente {...useDocumentosDoCliente(props)} />;
}
