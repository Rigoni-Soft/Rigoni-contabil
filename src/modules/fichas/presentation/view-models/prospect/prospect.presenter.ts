import type { AtividadeDoPasso } from "@/presentation/components/molecules/resultado-de-atividade.component";
import type { PendenciaDoPasso } from "@/presentation/components/organisms/pendencias-da-ficha.component";
import type {
  AtividadeSugeridaDto,
  DocumentoDaFichaDto,
} from "@/modules/fichas/application/dtos/ficha.dto";
import type { DocumentoDoProspectDto } from "@/modules/fichas/application/dtos/prospect.dto";
import {
  dadosParaSalvar,
  type DadosDaFicha,
} from "@/modules/fichas/presentation/view-models/ficha/ficha.presenter";
import { formatarCnae } from "@/shared/kernel/cnae";
import { MENSAGEM_DATA, MENSAGEM_NOME } from "@/shared/kernel/minimos-da-ficha";

export type PassoDoProspect =
  | "identificacao"
  | "empresa"
  | "endereco"
  | "atividade"
  | "contatos"
  | "socios"
  | "documentos"
  | "revisao";

export type PassoSalvavel = "identificacao" | "empresa" | "endereco" | "contatos" | "socios";

export const PASSOS_DO_PROSPECT: Array<[PassoDoProspect, string]> = [
  ["identificacao", "Você"],
  ["empresa", "Empresa"],
  ["endereco", "Endereço"],
  ["atividade", "Atividade"],
  ["contatos", "Contatos"],
  ["socios", "Sócios"],
  ["documentos", "Documentos"],
  ["revisao", "Revisão"],
];

export function dadosDoPassoDoProspect(
  passo: Exclude<PassoSalvavel, "identificacao">,
  dados: DadosDaFicha,
): Record<string, unknown> {
  const prontos = dadosParaSalvar(passo, dados);
  if (passo !== "empresa") return prontos;
  return Object.fromEntries(Object.entries(prontos).filter(([campo]) => campo !== "regime"));
}

export function pendenciasDoProspect(
  identificacao: { nome: string; contato: string },
  dados: DadosDaFicha,
): PendenciaDoPasso[] {
  const voce = [
    ...(identificacao.nome.trim() ? [] : ["Informe o seu nome."]),
    ...(identificacao.contato.trim() ? [] : ["Informe um telefone ou e-mail."]),
  ];
  const empresa = [
    ...(dados.empresa.razaoSocial[0]?.trim() ? [] : [MENSAGEM_NOME]),
    ...(dados.empresa.data ? [] : [MENSAGEM_DATA]),
  ];
  return [
    { passoId: "identificacao", rotulo: "Você", mensagens: voce },
    { passoId: "empresa", rotulo: "Empresa", mensagens: empresa },
  ].filter(({ mensagens }) => mensagens.length > 0);
}

export function atividadeDoProspect(
  atividade: AtividadeSugeridaDto & { principal?: boolean },
): AtividadeDoPasso {
  return {
    cnae: atividade.cnae,
    cnaeFormatado: formatarCnae(atividade.cnae),
    descricao: atividade.descricao,
    regime: "",
    anexos: [],
    fatorR: false,
    principal: atividade.principal,
  };
}

export function atividadesSalvas(
  passos: Record<string, Record<string, unknown>>,
): AtividadeDoPasso[] {
  const lista = passos.atividade?.atividades;
  if (!Array.isArray(lista)) return [];
  return (lista as Array<AtividadeSugeridaDto & { principal: boolean }>).map(atividadeDoProspect);
}

export function documentosDoProspect(documentos: DocumentoDoProspectDto[]): DocumentoDaFichaDto[] {
  return documentos.map((documento) => ({
    ...documento,
    id: `${documento.categoria}-${documento.socioRef ?? ""}-${documento.rotulo ?? ""}-${documento.versao}`,
    tipoMime: "",
    enviadoEm: "",
  }));
}
