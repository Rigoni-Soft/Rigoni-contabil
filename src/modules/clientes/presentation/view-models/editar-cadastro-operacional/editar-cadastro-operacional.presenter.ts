import type { LeituraDaLinha } from "@/presentation/components/organisms/editar-cadastro-operacional-form.component";
import type { CadastroOperacionalClienteDto } from "@/modules/clientes/application/ports/out/cliente-query.provider";
import type { ParcelamentoFormValues } from "@/modules/clientes/presentation/view-models/editar-cadastro-operacional/editar-cadastro-operacional.schema";
import { DAS_STATUS_LABEL, DAS_STATUSES } from "@/shared/kernel/das-status";
import {
  DOCUMENTO_OBRIGATORIO_STATUS_LABEL,
  DOCUMENTO_OBRIGATORIO_STATUSES,
} from "@/shared/kernel/documento-obrigatorio-status";
import { opcoesDe } from "@/shared/kernel/opcoes";
import { rotuloResponsavel } from "@/shared/kernel/responsavel";
import { soDigitos } from "@/shared/kernel/telefone";

export type { EditarCadastroOperacionalFormValues } from "@/presentation/components/organisms/editar-cadastro-operacional-form.component";

type Opcao = { id: string; nome: string };

export function opcoesResponsavel(
  dados: Pick<CadastroOperacionalClienteDto, "responsavelId" | "responsavelNome">,
  carregadas: Opcao[],
) {
  const atual =
    dados.responsavelId && dados.responsavelNome
      ? [{ id: dados.responsavelId, nome: dados.responsavelNome }]
      : [];
  return [...atual.filter((a) => !carregadas.some((c) => c.id === a.id)), ...carregadas];
}

export const nomeResponsavelAtual = (dados: CadastroOperacionalClienteDto) =>
  rotuloResponsavel(dados.responsavelId, dados.responsavelNome);

export type EstadoDaLeitura =
  | { estado: "lendo" }
  | { estado: "sugerido"; codigoGerado: boolean; cnpjConfere: boolean | null }
  | { estado: "falhou" };

export function leituraDaLinha(leitura: EstadoDaLeitura): LeituraDaLinha {
  switch (leitura.estado) {
    case "lendo":
      return { estado: "lendo", texto: "Lendo o PDF…" };
    case "sugerido":
      return {
        estado: "sugerido",
        texto: leitura.codigoGerado
          ? "Sugerido pelo PDF: confira. O PDF não traz código: gerei um, você pode trocar."
          : "Sugerido pelo PDF: confira",
        cnpjDivergente: leitura.cnpjConfere === false,
      };
    case "falhou":
      return { estado: "falhou", texto: "não consegui ler: digite à mão" };
  }
}

const ORIGEM_ROTULO: Record<
  NonNullable<NonNullable<ParcelamentoFormValues["acordo"]>["origem"]>,
  string
> = {
  receita_federal: "Receita Federal",
  pgfn: "PGFN",
};

export function resumoDoAcordo(acordo: ParcelamentoFormValues["acordo"]): string {
  if (!acordo) return "";
  const [ano, mes, dia] = acordo.dataDeAdesao?.split("-") ?? [];
  return [
    acordo.origem && ORIGEM_ROTULO[acordo.origem],
    acordo.totalDeParcelas &&
      `${acordo.totalDeParcelas} ${acordo.totalDeParcelas === 1 ? "parcela" : "parcelas"}`,
    acordo.valorDaParcelaCentavos &&
      (acordo.valorDaParcelaCentavos / 100).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
      }),
    acordo.dataDeAdesao && `adesão ${dia}/${mes}/${ano}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function semChaves<T extends object, K extends keyof T>(
  objeto: T,
  ...chaves: K[]
): Omit<T, K> {
  return Object.fromEntries(
    Object.entries(objeto).filter(([chave]) => !(chaves as string[]).includes(chave)),
  ) as Omit<T, K>;
}

export class FalhaDeEtapa extends Error {
  constructor(readonly etapa: string | null) {
    super("falha de transporte");
  }
}

export async function naEtapa<T>(etapa: string | null, passo: () => Promise<T>): Promise<T> {
  try {
    return await passo();
  } catch {
    throw new FalhaDeEtapa(etapa);
  }
}

export function mensagemDeFalhaDeEtapa(erro: unknown, padrao: string) {
  return erro instanceof FalhaDeEtapa && erro.etapa
    ? `Os dados foram salvos, mas não foi possível ${erro.etapa}. Verifique a conexão e tente novamente.`
    : padrao;
}

export function mudouParcelamentos(
  atuais: ParcelamentoFormValues[],
  salvos: CadastroOperacionalClienteDto["parcelamentos"],
): boolean {
  if (atuais.length !== salvos.length) return true;
  return atuais.some((atual) => {
    const salvo = salvos.find((p) => p.id === atual.id);
    if (!salvo || salvo.quitado) return !salvo;
    return (
      atual.codigo !== salvo.codigo ||
      atual.parcelasRestantes !== salvo.parcelasRestantes ||
      atual.interno !== salvo.interno
    );
  });
}

export const contatoNovo = () => ({ nome: "", telefone: "", email: "" });

const PARCELAS_RESTANTES_DO_PARCELAMENTO_NOVO = 1;

export const parcelamentoNovo = (): ParcelamentoFormValues => ({
  codigo: "",
  parcelasRestantes: PARCELAS_RESTANTES_DO_PARCELAMENTO_NOVO,
  interno: false,
  quitado: false,
  temEnvio: false,
  enviadoNoMes: false,
  arquivoNome: "",
});

type ContatoDaLinha = { id?: string; nome: string; telefone: string };
const contatoEmBranco = (c: ContatoDaLinha) => !c.id && !c.nome.trim() && !soDigitos(c.telefone);
const parcelamentoEmBranco = (p: ParcelamentoFormValues) =>
  !p.id &&
  !p.arquivo &&
  !p.codigo.trim() &&
  (Number.isNaN(p.parcelasRestantes) ||
    p.parcelasRestantes === PARCELAS_RESTANTES_DO_PARCELAMENTO_NOVO);

export function descartarLinhasEmBranco<
  T extends { contatos: ContatoDaLinha[]; parcelamentos: ParcelamentoFormValues[] },
>(valores: T) {
  const manter = <L>(linhas: L[], emBranco: (l: L) => boolean) =>
    linhas.flatMap((linha, indice) => (emBranco(linha) ? [] : [indice]));
  const contatos = manter(valores.contatos, contatoEmBranco);
  const parcelamentos = manter(valores.parcelamentos, parcelamentoEmBranco);
  return {
    valores: {
      ...valores,
      contatos: contatos.map((i) => valores.contatos[i]),
      parcelamentos: parcelamentos.map((i) => valores.parcelamentos[i]),
    },
    contatos,
    parcelamentos,
  };
}

const ehIndiceDeLista = (chave: string) => !Number.isNaN(Number(chave));

export function reposicionarErros(erros: unknown, indicesOriginais: number[]): unknown {
  if (!Array.isArray(erros)) return erros;
  const reposicionados: Record<string, unknown> & unknown[] = Object.assign(
    [],
    Object.fromEntries(Object.entries(erros).filter(([chave]) => !ehIndiceDeLista(chave))),
  );
  erros.forEach((erro, indice) => {
    if (erro !== undefined) reposicionados[indicesOriginais[indice]] = erro;
  });
  return reposicionados;
}

export const OPCOES_DOCUMENTO = opcoesDe(
  DOCUMENTO_OBRIGATORIO_STATUSES,
  DOCUMENTO_OBRIGATORIO_STATUS_LABEL,
);
const OPCOES_DAS = opcoesDe(
  DAS_STATUSES.filter((status) => status !== "enviado"),
  DAS_STATUS_LABEL,
);
const OPCAO_DAS_ENVIADO = opcoesDe(["enviado"] as const, DAS_STATUS_LABEL);
export const opcoesDeDas = (enviadoPeloSistema: boolean) =>
  enviadoPeloSistema ? [...OPCOES_DAS, ...OPCAO_DAS_ENVIADO] : OPCOES_DAS;
