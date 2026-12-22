import {
  type ContagensDoDashboardDoSocietarioDto,
  type EmpresaComProvidenciasEmAbertoDto,
  type FiltroDeProvidenciasEmAbertoDto,
  type PaginaDeProvidenciasEmAbertoDto,
} from "@/modules/fichas/application/dtos/dashboard-do-societario.dto";
import { rotuloDoTipo } from "@/modules/fichas/presentation/view-models/ficha/ficha.presenter";
import {
  hrefDaFicha,
  hrefDaFila,
  hrefDeProvidenciar,
  PARA_CONCLUIR,
  PEDIDOS_A_ANUIR,
} from "@/modules/fichas/presentation/view-models/lista-de-fichas/lista-de-fichas.presenter";
import { formatarDataIso } from "@/shared/kernel/data-iso";
import { EMPRESAS_POR_PAGINA } from "@/shared/kernel/empresas-por-pagina";
import { ROTA_SOCIETARIO_PROVIDENCIAS } from "@/shared/kernel/setores";
import { seProvidencia } from "@/shared/kernel/tipos-de-ficha";

export type CardDoDashboard = { id: string; titulo: string; quantidade: number; href: string };

export type LinhaDeProvidencias = {
  id: string;
  empresa: string;
  cnpj: string | null;
  tipo: string | null;
  href: string;
  vencidas: number;
  providencias: Array<{
    chave: string;
    nome: string;
    obrigatoria: boolean;
    prazoTexto: string;
    vencida: boolean;
  }>;
};

export const ROTULOS_DOS_FILTROS: Record<FiltroDeProvidenciasEmAbertoDto, string> = {
  vencidas: "Providências vencidas",
  vencem_em_7_dias: "Vencem em 7 dias",
};

export function filtroDaUrl(
  valor: string | string[] | undefined,
): FiltroDeProvidenciasEmAbertoDto | null {
  return valor === "vencidas" || valor === "vencem_em_7_dias" ? valor : null;
}

export function paginaDaUrl(valor: string | string[] | undefined): number {
  const pagina = typeof valor === "string" ? Number.parseInt(valor, 10) : 1;
  return Number.isInteger(pagina) && pagina >= 1 ? pagina : 1;
}

export const hrefDasProvidencias = (filtro: FiltroDeProvidenciasEmAbertoDto | null, pagina = 1) => {
  const consulta = new URLSearchParams();
  if (filtro) consulta.set("filtro", filtro);
  if (pagina > 1) consulta.set("pagina", String(pagina));
  const texto = consulta.toString();
  return texto ? `${ROTA_SOCIETARIO_PROVIDENCIAS}?${texto}` : ROTA_SOCIETARIO_PROVIDENCIAS;
};

const cardDaFila = (
  { id, titulo }: { id: string; titulo: string },
  quantidade: number,
): CardDoDashboard => ({ id, titulo, quantidade, href: hrefDaFila(id) });

export function cardsDoDashboard(
  contagens: ContagensDoDashboardDoSocietarioDto,
  mostraPedidosAAnuir: boolean,
): CardDoDashboard[] {
  const cards: CardDoDashboard[] = [
    cardDaFila(PARA_CONCLUIR, contagens.fichasParaConcluir),
    {
      id: "vencidas",
      titulo: ROTULOS_DOS_FILTROS.vencidas,
      quantidade: contagens.providenciasVencidas,
      href: hrefDasProvidencias("vencidas"),
    },
    {
      id: "vencem-em-7-dias",
      titulo: ROTULOS_DOS_FILTROS.vencem_em_7_dias,
      quantidade: contagens.vencemEm7Dias,
      href: hrefDasProvidencias("vencem_em_7_dias"),
    },
  ];
  if (mostraPedidosAAnuir) {
    cards.push(cardDaFila(PEDIDOS_A_ANUIR, contagens.pedidosDeCancelamentoAAnuir));
  }
  return cards;
}

function prazoPorExtenso(prazo: string | null): string {
  return prazo ? formatarDataIso(prazo) : "sem prazo";
}

function hrefDaEmpresa(item: EmpresaComProvidenciasEmAbertoDto): string {
  if (item.fichaId) {
    return seProvidencia(item.tipo) ? hrefDeProvidenciar(item.fichaId) : hrefDaFicha(item.fichaId);
  }
  return `/clientes/${item.clienteId ?? ""}/providencias`;
}

export function linhasDeProvidencias(
  pagina: PaginaDeProvidenciasEmAbertoDto,
): LinhaDeProvidencias[] {
  return pagina.itens.map((item) => ({
    id: `${item.origem}:${item.fichaId ?? item.clienteId}`,
    empresa: item.empresa,
    cnpj: item.cnpj,
    tipo: item.tipo ? rotuloDoTipo(item.tipo) : null,
    href: hrefDaEmpresa(item),
    vencidas: item.vencidas,
    providencias: item.providencias.map((providencia) => ({
      chave: providencia.chave,
      nome: providencia.nome,
      obrigatoria: providencia.obrigatoria,
      prazoTexto: `${providencia.vencida ? "Venceu em " : ""}${prazoPorExtenso(providencia.prazo)}`,
      vencida: providencia.vencida,
    })),
  }));
}

export function paginacaoDaLista(
  pagina: PaginaDeProvidenciasEmAbertoDto,
  filtro: FiltroDeProvidenciasEmAbertoDto | null,
) {
  const totalDePaginas = Math.max(1, Math.ceil(pagina.total / EMPRESAS_POR_PAGINA));
  return {
    rotulo: `Página ${pagina.pagina} de ${totalDePaginas}`,
    anteriorHref: pagina.pagina > 1 ? hrefDasProvidencias(filtro, pagina.pagina - 1) : undefined,
    proximaHref:
      pagina.pagina < totalDePaginas ? hrefDasProvidencias(filtro, pagina.pagina + 1) : undefined,
  };
}
