import { useState } from "react";

import type { FichaDoProspectDto } from "@/modules/fichas/application/dtos/prospect.dto";
import {
  documentosDaFicha,
  type SocioParaDocumento,
} from "@/modules/fichas/presentation/view-models/ficha/documentos.presenter";
import {
  COMO_O_ADM,
  ehCategoriaDeDocumento,
  podeAnexarDocumentoNaFicha,
  validarDocumentoDaFicha,
} from "@/shared/kernel/documentos-da-ficha";

import { documentosDoProspect } from "./prospect.presenter";

type Aberta = Extract<FichaDoProspectDto, { situacao: "aberta" }>;

type EntradaDosAnexos = {
  tipo: Aberta["tipo"];
  documentos: Aberta["documentos"];
  socios: SocioParaDocumento[];
  recusar: (mensagem: string) => void;
  enviarArquivo: (dados: Record<string, string | File>) => void;
};

export function useAnexosDoProspect({
  tipo,
  documentos,
  socios,
  recusar,
  enviarArquivo,
}: EntradaDosAnexos) {
  const [rotuloAvulso, setRotuloAvulso] = useState("");

  const anexar = (
    categoria: string,
    arquivo: File,
    extra: { socioRef?: string; rotulo?: string } = {},
  ) => {
    const jaNaFicha = documentos.reduce((total, doc) => total + doc.tamanhoEmBytes, 0);
    const validacao = validarDocumentoDaFicha(arquivo.type, arquivo.size, jaNaFicha);
    if (validacao.erro) {
      recusar(validacao.erro);
      return;
    }
    enviarArquivo({
      categoria,
      ...(extra.socioRef && { socioRef: extra.socioRef }),
      ...(extra.rotulo && { rotulo: extra.rotulo }),
      arquivo,
    });
  };

  const arquivos = documentosDaFicha(documentosDoProspect(documentos), socios, {
    anexar,
    remover: () => undefined,
    removivel: false,
  });
  const daEmpresa = arquivos.grupos
    .map((grupo) => ({
      ...grupo,
      linhas: grupo.linhas.filter(
        ({ chave }) =>
          ehCategoriaDeDocumento(chave) && podeAnexarDocumentoNaFicha(COMO_O_ADM, chave, tipo),
      ),
    }))
    .filter((grupo) => grupo.linhas.length > 0);

  return {
    documentosDosSocios: arquivos.socios,
    documentosDaEmpresa: daEmpresa,
    avulso: {
      linhas: arquivos.avulsos,
      rotulo: rotuloAvulso,
      aoMudarRotulo: setRotuloAvulso,
      aoEscolher: (arquivo: File) => {
        anexar("outros", arquivo, { rotulo: rotuloAvulso.trim() });
        setRotuloAvulso("");
      },
    },
  };
}
