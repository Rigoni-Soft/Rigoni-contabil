import type { ValoresDaProvidencia } from "@/presentation/components/molecules/campos-de-providencia.component";
import type { ProvidenciaNaLista } from "@/presentation/components/molecules/linha-de-providencia.component";
import type { GrupoNoFormulario } from "@/presentation/components/organisms/formulario-de-providencias.component";
import type { GrupoDeProvidencias } from "@/presentation/components/organisms/providencias-da-ficha.component";
import type {
  ProvidenciaDaFichaDto,
  ProvidenciaDoClienteDto,
} from "@/modules/fichas/application/dtos/ficha.dto";
import {
  ESTADOS_DA_PROVIDENCIA,
  type EstadoDaProvidencia,
} from "@/shared/kernel/catalogo-de-providencias";
import { formatarDataIso, FORMATO_DATA_ISO } from "@/shared/kernel/data-iso";

export type { ValoresDaProvidencia };

export type ProvidenciaParaMostrar = ProvidenciaDaFichaDto | ProvidenciaDoClienteDto;

export const TITULO_DAS_QUE_TRAVAM = "Travam a conclusão";
export const TITULO_DAS_POSTERGAVEIS = "Podem ficar para depois";

const ROTULO_DO_ESTADO: Readonly<Record<EstadoDaProvidencia, string>> = {
  a_fazer: "A fazer",
  feito: "Feito",
  falta_assinar: "Falta assinar",
  nao_se_aplica: "Não se aplica",
};

const ROTULO_DO_VALOR: Readonly<Record<string, string>> = {
  protocolo: "Protocolo",
  codigo_no_sistema_contabil: "Código no sistema contábil",
};

export const OPCOES_DE_ESTADO = ESTADOS_DA_PROVIDENCIA.map((valor) => ({
  valor,
  rotulo: ROTULO_DO_ESTADO[valor],
}));

export function opcoesDeSetor(rotulos: Readonly<Record<string, string>>) {
  return Object.entries(rotulos)
    .map(([valor, rotulo]) => ({ valor, rotulo }))
    .sort((a, b) => a.rotulo.localeCompare(b.rotulo, "pt-BR", { sensitivity: "base" }));
}

export function dataCurta(iso: string | null): string | null {
  const dia = iso?.slice(0, 10);
  return dia && FORMATO_DATA_ISO.test(dia) ? formatarDataIso(dia) : null;
}

function rotuloDoEstado(estado: string): string {
  return ROTULO_DO_ESTADO[estado as EstadoDaProvidencia] ?? estado;
}

function eDaFicha(item: ProvidenciaParaMostrar): item is ProvidenciaDaFichaDto {
  return "prazo" in item;
}

function prazoParaMostrar(item: ProvidenciaParaMostrar): ProvidenciaNaLista["prazo"] {
  if (!eDaFicha(item) || !item.prazo) return null;
  if (item.vencida) return { texto: `Venceu em ${dataCurta(item.prazo)}`, vencida: true };
  const dias = item.diasParaVencer;
  if (dias === null) return null;
  if (dias <= 0) return { texto: "Vence hoje", vencida: false };
  return { texto: dias === 1 ? "Vence em 1 dia" : `Vence em ${dias} dias`, vencida: false };
}

export function rotuloDoValor(item: ProvidenciaParaMostrar): string | undefined {
  return item.tipoDeValor ? ROTULO_DO_VALOR[item.tipoDeValor] : undefined;
}

export function providenciaNaLista(
  item: ProvidenciaParaMostrar,
  rotulosDeSetor: Readonly<Record<string, string>>,
): ProvidenciaNaLista {
  const detalhes = [
    dataCurta(item.data) && `Data ${dataCurta(item.data)}`,
    item.valor && `${rotuloDoValor(item) ?? "Valor"} ${item.valor}`,
    item.responsavel && `Responsável ${item.responsavel}`,
    item.setorDoAcesso && `Acesso com ${rotulosDeSetor[item.setorDoAcesso] ?? item.setorDoAcesso}`,
    eDaFicha(item) && item.documentoAnexado && "Documento anexado",
  ].filter((detalhe): detalhe is string => Boolean(detalhe));
  return {
    chave: item.chave,
    nome: item.nome,
    estadoRotulo: rotuloDoEstado(item.estado),
    detalhes,
    observacao: item.observacao,
    prazo: prazoParaMostrar(item),
  };
}

function agrupar<T>(
  itens: readonly ProvidenciaParaMostrar[],
  montar: (item: ProvidenciaParaMostrar) => T,
) {
  const obrigatoria = (item: ProvidenciaParaMostrar) => eDaFicha(item) && item.obrigatoria;
  return [
    { titulo: TITULO_DAS_QUE_TRAVAM, providencias: itens.filter(obrigatoria).map(montar) },
    {
      titulo: TITULO_DAS_POSTERGAVEIS,
      providencias: itens.filter((item) => !obrigatoria(item)).map(montar),
    },
  ].filter((grupo) => grupo.providencias.length > 0);
}

export function gruposDeProvidencias(
  itens: readonly ProvidenciaParaMostrar[],
  rotulosDeSetor: Readonly<Record<string, string>>,
): GrupoDeProvidencias[] {
  return agrupar(itens, (item) => providenciaNaLista(item, rotulosDeSetor));
}

type Setores = readonly { valor: string; rotulo: string }[];

export function gruposDoFormulario(
  itens: readonly ProvidenciaParaMostrar[],
  valores: Readonly<Record<string, ValoresDaProvidencia>>,
  setores: Setores,
  aoMudar: (chave: string, parcial: Partial<ValoresDaProvidencia>) => void,
): GrupoNoFormulario[] {
  return agrupar(itens, (item) => ({
    chave: item.chave,
    nome: item.nome,
    prazo: prazoParaMostrar(item),
    valores: valores[item.chave],
    opcoesDeEstado: OPCOES_DE_ESTADO,
    rotuloDoValor: rotuloDoValor(item),
    opcoesDeSetor: item.acessoAPortal ? [...setores] : undefined,
    aoMudar: (parcial: Partial<ValoresDaProvidencia>) => aoMudar(item.chave, parcial),
  }));
}

export function marcasAlteradas(
  itens: readonly ProvidenciaParaMostrar[],
  valores: Readonly<Record<string, ValoresDaProvidencia>>,
  setores: Setores,
  gravados: Readonly<Record<string, ValoresDaProvidencia>>,
) {
  const validos = setores.map((setor) => setor.valor);
  return itens.flatMap((item) => {
    const marca = marcaDoFormulario(item, valores[item.chave], validos);
    const gravada = marcaDoFormulario(item, gravados[item.chave], validos);
    return JSON.stringify(marca) === JSON.stringify(gravada) ? [] : [{ nome: item.nome, marca }];
  });
}

export function valoresDoFormulario(item: ProvidenciaParaMostrar): ValoresDaProvidencia {
  return {
    estado: item.estado,
    data: item.data?.slice(0, 10) ?? "",
    valor: item.valor ?? "",
    setorDoAcesso: item.setorDoAcesso ?? "",
    responsavel: item.responsavel ?? "",
    observacao: item.observacao ?? "",
  };
}

export function marcaDoFormulario(
  item: ProvidenciaParaMostrar,
  valores: ValoresDaProvidencia,
  setoresValidos: readonly string[],
) {
  const vazioParaNulo = (texto: string) => (texto.trim() === "" ? null : texto.trim());
  const guardaValor = item.tipoDeValor !== null;
  const guardaSetor = item.acessoAPortal;
  return {
    chave: item.chave,
    estado: valores.estado,
    data: vazioParaNulo(valores.data),
    observacao: vazioParaNulo(valores.observacao),
    responsavel: vazioParaNulo(valores.responsavel),
    valor: guardaValor ? vazioParaNulo(valores.valor) : null,
    setorDoAcesso:
      guardaSetor && setoresValidos.includes(valores.setorDoAcesso) ? valores.setorDoAcesso : null,
  };
}
