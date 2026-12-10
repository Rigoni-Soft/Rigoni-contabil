import type { CategoriaDeDocumento } from "@/shared/kernel/documentos-da-ficha";

export type DocumentoRegistrado = {
  categoria: string;
  socioRef: string | null;
  rotulo: string | null;
};

export type SocioDaFicha = { ref: string; nome: string };

export type PendenciaDeDocumento = {
  categoria: CategoriaDeDocumento;
  socioRef: string | null;
  socioNome: string | null;
};

type Exigidos = {
  daEmpresa: readonly CategoriaDeDocumento[];
  porSocio: readonly CategoriaDeDocumento[];
};

const SEM_EXIGENCIA: Exigidos = { daEmpresa: [], porSocio: [] };

const EXIGIDOS_POR_TIPO: Readonly<Record<string, Exigidos>> = {
  abertura: { daEmpresa: [], porSocio: ["rg_e_cpf", "comprovante_de_residencia"] },
  transferencia: {
    daEmpresa: ["contrato_social", "cartao_cnpj", "documento_de_mudanca_de_escritorio"],
    porSocio: ["rg_e_cpf"],
  },
  alteracao: SEM_EXIGENCIA,
  baixa: SEM_EXIGENCIA,
};

export function sociosDoPasso(dados: Record<string, unknown> | undefined): SocioDaFicha[] {
  const socios = dados?.socios;
  if (!Array.isArray(socios)) return [];
  return socios.map((socio: unknown, indice) => {
    const item = (typeof socio === "object" && socio !== null ? socio : {}) as Record<
      string,
      unknown
    >;
    const id = typeof item.id === "string" && item.id !== "" ? item.id : String(indice);
    const nome = typeof item.nome === "string" ? item.nome.trim() : "";
    return { ref: id, nome: nome || `Sócio ${indice + 1}` };
  });
}

export function pendenciasDeDocumentos(
  tipoDeFicha: string,
  socios: readonly SocioDaFicha[],
  anexados: readonly DocumentoRegistrado[],
): PendenciaDeDocumento[] {
  const exigidos = EXIGIDOS_POR_TIPO[tipoDeFicha] ?? SEM_EXIGENCIA;
  const jaTem = (categoria: string, socioRef: string | null) =>
    anexados.some((doc) => doc.categoria === categoria && doc.socioRef === socioRef);

  const daEmpresa = exigidos.daEmpresa
    .filter((categoria) => !jaTem(categoria, null))
    .map((categoria) => ({ categoria, socioRef: null, socioNome: null }));
  const dosSocios = socios.flatMap((socio) =>
    exigidos.porSocio
      .filter((categoria) => !jaTem(categoria, socio.ref))
      .map((categoria) => ({ categoria, socioRef: socio.ref, socioNome: socio.nome })),
  );
  return [...daEmpresa, ...dosSocios];
}
