import type { GrupoDeDocumentos } from "@/presentation/components/molecules/grupo-de-documentos.component";
import type { VersaoDeDocumento } from "@/presentation/components/molecules/historico-de-versoes.component";
import type { LinhaDoDocumento } from "@/presentation/components/molecules/linha-de-documento.component";
import type { PendenciaDoPasso } from "@/presentation/components/organisms/pendencias-da-ficha.component";
import type {
  DocumentoDaFichaDto,
  PendenciaDeDocumentoDto,
} from "@/modules/fichas/application/dtos/ficha.dto";
import { quandoFormatado } from "@/modules/fichas/presentation/view-models/ficha/ficha.presenter";
import type { AtorDoAcesso } from "@/shared/kernel/acesso-ao-cliente";
import {
  CATEGORIA_OUTROS,
  CATEGORIAS_DA_EMPRESA,
  CATEGORIAS_DE_DOCUMENTO,
  CATEGORIAS_DO_SOCIO,
  ehCategoriaDeDocumento,
  podeAnexarDocumentoNaFicha,
  ROTULO_DA_CATEGORIA,
} from "@/shared/kernel/documentos-da-ficha";

export const ACEITAR_DOCUMENTO = ".pdf,.doc,.docx,.jpg,.jpeg,.png";

export type SocioParaDocumento = { ref: string; nome: string };

export type AcoesDeDocumento = {
  anexar: (
    categoria: string,
    arquivo: File,
    extra?: { socioRef?: string; rotulo?: string },
  ) => void;
  remover: (documentoId: string) => void;
  removivel: boolean;
};

export function sociosParaDocumento(socios: { id: string; nome: string }[]): SocioParaDocumento[] {
  return socios.map((socio, indice) => ({
    ref: socio.id,
    nome: socio.nome.trim() || `Sócio ${indice + 1}`,
  }));
}

/** Os sócios como o passo do formulário os guarda (JSON livre): só entram os com id e nome. */
export function sociosDoPasso(passo: unknown): SocioParaDocumento[] {
  if (!Array.isArray(passo)) return [];
  const validos = passo.filter(
    (socio): socio is { id: string; nome: string } =>
      typeof socio?.id === "string" && typeof socio?.nome === "string",
  );
  return sociosParaDocumento(validos);
}

/** Categorias que o ator anexa no Cliente já existente (a regra é a da Ficha de alteração). */
export function categoriasAnexaveis(ator: AtorDoAcesso): string[] {
  return CATEGORIAS_DE_DOCUMENTO.filter((categoria) =>
    podeAnexarDocumentoNaFicha(ator, categoria, "alteracao"),
  );
}

function formatarTamanho(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

const rotuloDaCategoria = (categoria: string): string =>
  ehCategoriaDeDocumento(categoria) ? ROTULO_DA_CATEGORIA[categoria] : categoria;

const versaoDe = (doc: DocumentoDaFichaDto): VersaoDeDocumento => ({
  id: doc.id,
  versao: doc.versao,
  nome: doc.nomeDoArquivo,
  quando: doc.enviadoEm ? quandoFormatado(doc.enviadoEm) : undefined,
  tamanho: formatarTamanho(doc.tamanhoEmBytes),
});

const chaveDe = (categoria: string, socioRef: string | null, rotulo: string | null) =>
  `${categoria}|${socioRef ?? ""}|${rotulo ?? ""}`;

function versoesPorChave(docs: DocumentoDaFichaDto[]): Map<string, DocumentoDaFichaDto[]> {
  const mapa = new Map<string, DocumentoDaFichaDto[]>();
  for (const doc of docs) {
    const chave = chaveDe(doc.categoria, doc.socioRef, doc.rotulo);
    mapa.set(chave, [...(mapa.get(chave) ?? []), doc]);
  }
  for (const versoes of mapa.values()) versoes.sort((a, b) => a.versao - b.versao);
  return mapa;
}

function linhaDe(
  chave: string,
  rotulo: string,
  versoes: DocumentoDaFichaDto[] | undefined,
  acoes: AcoesDeDocumento,
  anexar: (arquivo: File) => void,
  rotuloAcessivel?: string,
): LinhaDoDocumento {
  const atual = versoes?.at(-1);
  return {
    chave,
    rotulo,
    rotuloAcessivel,
    atual: atual && versaoDe(atual),
    anteriores: (versoes ?? []).slice(0, -1).map(versaoDe),
    aoEscolher: anexar,
    aoRemover: acoes.removivel && atual ? () => acoes.remover(atual.id) : undefined,
  };
}

export function documentosDaFicha(
  docs: DocumentoDaFichaDto[],
  socios: SocioParaDocumento[],
  acoes: AcoesDeDocumento,
): { grupos: GrupoDeDocumentos[]; socios: GrupoDeDocumentos[]; avulsos: LinhaDoDocumento[] } {
  const porChave = versoesPorChave(docs);

  const daEmpresa: GrupoDeDocumentos = {
    titulo: "Documentos da empresa",
    linhas: CATEGORIAS_DA_EMPRESA.map((categoria) =>
      linhaDe(
        categoria,
        ROTULO_DA_CATEGORIA[categoria],
        porChave.get(chaveDe(categoria, null, null)),
        acoes,
        (arquivo) => acoes.anexar(categoria, arquivo),
      ),
    ),
  };
  const dosSocios: GrupoDeDocumentos[] = socios.map((socio) => ({
    titulo: `Documentos de ${socio.nome}`,
    linhas: CATEGORIAS_DO_SOCIO.map((categoria) =>
      linhaDe(
        `${categoria}-${socio.ref}`,
        ROTULO_DA_CATEGORIA[categoria],
        porChave.get(chaveDe(categoria, socio.ref, null)),
        acoes,
        (arquivo) => acoes.anexar(categoria, arquivo, { socioRef: socio.ref }),
        `${ROTULO_DA_CATEGORIA[categoria]} de ${socio.nome}`,
      ),
    ),
  }));

  const rotulosAvulsos = [
    ...new Set(
      docs
        .filter((doc) => doc.categoria === CATEGORIA_OUTROS && doc.rotulo)
        .map((doc) => doc.rotulo as string),
    ),
  ];
  const avulsos = rotulosAvulsos.map((rotulo) =>
    linhaDe(
      `outros-${rotulo}`,
      rotulo,
      porChave.get(chaveDe(CATEGORIA_OUTROS, null, rotulo)),
      acoes,
      (arquivo) => acoes.anexar(CATEGORIA_OUTROS, arquivo, { rotulo }),
    ),
  );

  return { grupos: [daEmpresa], socios: dosSocios, avulsos };
}

export function pendenciasDeDocumentos(pendencias: PendenciaDeDocumentoDto[]): PendenciaDoPasso[] {
  const daEmpresa = pendencias.filter(({ socioNome }) => !socioNome);
  const dosSocios = pendencias.filter(({ socioNome }) => socioNome);
  const resultado: PendenciaDoPasso[] = [];
  if (daEmpresa.length > 0) {
    resultado.push({
      passoId: "documentos",
      rotulo: "Documentos",
      mensagens: daEmpresa.map(({ categoria }) => `Falta ${rotuloDaCategoria(categoria)}.`),
    });
  }
  if (dosSocios.length > 0) {
    resultado.push({
      passoId: "socios",
      rotulo: "Sócios",
      mensagens: dosSocios.map(
        ({ categoria, socioNome }) => `Falta ${rotuloDaCategoria(categoria)} de ${socioNome}.`,
      ),
    });
  }
  return resultado;
}
