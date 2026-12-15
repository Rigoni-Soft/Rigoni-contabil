import type { GrupoDeDocumentos } from "@/presentation/components/molecules/grupo-de-documentos.component";
import type { LinhaDoDocumento } from "@/presentation/components/molecules/linha-de-documento.component";
import type { DocumentoDoClienteDto } from "@/modules/fichas/application/dtos/ficha.dto";
import {
  documentosDaFicha,
  type SocioParaDocumento,
} from "@/modules/fichas/presentation/view-models/ficha/documentos.presenter";

export type AcoesDosDocumentosDoCliente = {
  anexar: (
    categoria: string,
    arquivo: File,
    extra?: { socioRef?: string; rotulo?: string },
  ) => void;
  abrir: (documentoId: string) => void;
};

const categoriaDaLinha = (chave: string): string => chave.split("-")[0];

/**
 * Só aparece o que o ator lê (há documento) ou pode anexar; quem só lê não vê o botão de anexar.
 * A nova versão nunca apaga a anterior: o histórico fica na própria linha.
 */
export function documentosDoCliente(
  documentos: DocumentoDoClienteDto[],
  socios: SocioParaDocumento[],
  anexaveis: readonly string[],
  acoes: AcoesDosDocumentosDoCliente,
): { grupos: GrupoDeDocumentos[]; podeAnexarOutros: boolean } {
  const ids = new Map(documentos.map((doc) => [doc.id, doc.id]));
  const montados = documentosDaFicha(documentos, socios, {
    anexar: acoes.anexar,
    remover: () => undefined,
    removivel: false,
  });

  const ajustar = (linha: LinhaDoDocumento): LinhaDoDocumento | null => {
    const podeAnexar = anexaveis.includes(categoriaDaLinha(linha.chave));
    if (!linha.atual && !podeAnexar) return null;
    return {
      ...linha,
      semAnexar: !podeAnexar,
      aoAbrir:
        linha.atual && ids.has(linha.atual.id) ? () => acoes.abrir(linha.atual!.id) : undefined,
    };
  };
  const grupo = (g: GrupoDeDocumentos): GrupoDeDocumentos => ({
    ...g,
    linhas: g.linhas.flatMap((linha) => ajustar(linha) ?? []),
  });

  const avulsos = montados.avulsos.flatMap((linha) => ajustar({ ...linha, chave: "outros" }) ?? []);
  const grupos = [
    ...montados.grupos.map(grupo),
    ...montados.socios.map(grupo),
    ...(avulsos.length > 0 ? [{ titulo: "Outros", linhas: avulsos }] : []),
  ].filter((g) => g.linhas.length > 0);
  return { grupos, podeAnexarOutros: anexaveis.includes("outros") };
}
