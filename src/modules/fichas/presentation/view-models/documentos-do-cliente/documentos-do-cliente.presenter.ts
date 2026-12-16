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

type AlteracaoInformada =
  | { impedimento: string }
  | { impedimento: undefined; numeroDaAlteracao: number; dataDaAlteracao: string };

export function alteracaoInformada(numero: string, data: string, hoje: string): AlteracaoInformada {
  const numeroDaAlteracao = Number(numero);
  if (!Number.isInteger(numeroDaAlteracao) || numeroDaAlteracao <= 0 || data === "") {
    return { impedimento: "Informe o número e a data da alteração contratual." };
  }
  if (data > hoje) return { impedimento: "A data da alteração contratual não pode ser futura." };
  return { impedimento: undefined, numeroDaAlteracao, dataDaAlteracao: data };
}

export function documentosDoCliente(
  documentos: DocumentoDoClienteDto[],
  socios: SocioParaDocumento[],
  anexaveis: readonly string[],
  acoes: AcoesDosDocumentosDoCliente,
): { grupos: GrupoDeDocumentos[]; podeAnexarOutros: boolean } {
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
      semAnexar: !podeAnexar || categoriaDaLinha(linha.chave) === "alteracoes_contratuais",
      aoAbrir: linha.atual ? () => acoes.abrir(linha.atual!.id) : undefined,
    };
  };
  const grupo = (bruto: GrupoDeDocumentos): GrupoDeDocumentos => ({
    ...bruto,
    linhas: bruto.linhas.flatMap((linha) => ajustar(linha) ?? []),
  });

  const avulsos = montados.avulsos.flatMap((linha) => ajustar({ ...linha, chave: "outros" }) ?? []);
  const grupos = [
    ...montados.grupos.map(grupo),
    ...montados.socios.map(grupo),
    ...(avulsos.length > 0 ? [{ titulo: "Outros", linhas: avulsos }] : []),
  ].filter((montado) => montado.linhas.length > 0);
  return { grupos, podeAnexarOutros: anexaveis.includes("outros") };
}
