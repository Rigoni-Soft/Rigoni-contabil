import type {
  ContagensDoDashboardDoSocietarioDto,
  EmpresaComProvidenciasEmAbertoDto,
  FiltroDeProvidenciasEmAbertoDto,
  PaginaDeProvidenciasEmAbertoDto,
} from "@/modules/fichas/application/dtos/dashboard-do-societario.dto";
import {
  hrefDaFicha,
  hrefDeProvidenciar,
} from "@/modules/fichas/presentation/view-models/lista-de-fichas/lista-de-fichas.presenter";
import { formatarDataIso } from "@/shared/kernel/data-iso";
import { ROTA_FICHAS } from "@/shared/kernel/rotas";
import { ROTA_SOCIETARIO_PROVIDENCIAS } from "@/shared/kernel/setores";
import { TIPOS_QUE_SE_PROVIDENCIAM } from "@/shared/kernel/tipos-de-ficha";

export const EMPRESAS_POR_PAGINA = 10;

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
    prazo: string | null;
    vencida: boolean;
  }>;
};

const ROTULOS_DO_TIPO: Record<string, string> = {
  abertura: "Abertura",
  transferencia: "Transferência",
  alteracao: "Alteração",
  baixa: "Baixa",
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

export function cardsDoDashboard(
  contagens: ContagensDoDashboardDoSocietarioDto,
  mostraPedidosAAnuir: boolean,
): CardDoDashboard[] {
  const cards: CardDoDashboard[] = [
    {
      id: "para-concluir",
      titulo: "Formulários para concluir",
      quantidade: contagens.fichasParaConcluir,
      href: `${ROTA_FICHAS}?fila=para-concluir`,
    },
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
    cards.push({
      id: "pedidos-a-anuir",
      titulo: "Pedidos de cancelamento a anuir",
      quantidade: contagens.pedidosDeCancelamentoAAnuir,
      href: `${ROTA_FICHAS}?fila=pedidos-a-anuir`,
    });
  }
  return cards;
}

export function prazoPorExtenso(prazo: string | null): string {
  return prazo ? formatarDataIso(prazo) : "sem prazo";
}

function hrefDaEmpresa(item: EmpresaComProvidenciasEmAbertoDto): string {
  if (item.fichaId) {
    return TIPOS_QUE_SE_PROVIDENCIAM.includes(item.tipo ?? "")
      ? hrefDeProvidenciar(item.fichaId)
      : hrefDaFicha(item.fichaId);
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
    tipo: item.tipo ? (ROTULOS_DO_TIPO[item.tipo] ?? null) : null,
    href: hrefDaEmpresa(item),
    vencidas: item.vencidas,
    providencias: item.providencias.map((providencia) => ({
      chave: providencia.chave,
      nome: providencia.nome,
      obrigatoria: providencia.obrigatoria,
      prazo: providencia.prazo,
      vencida: providencia.vencida,
    })),
  }));
}

export function paginacaoDaLista(
  pagina: PaginaDeProvidenciasEmAbertoDto,
  filtro: FiltroDeProvidenciasEmAbertoDto | null,
  limite = EMPRESAS_POR_PAGINA,
) {
  const totalDePaginas = Math.max(1, Math.ceil(pagina.total / limite));
  return {
    rotulo: `Página ${pagina.pagina} de ${totalDePaginas}`,
    anteriorHref: pagina.pagina > 1 ? hrefDasProvidencias(filtro, pagina.pagina - 1) : undefined,
    proximaHref:
      pagina.pagina < totalDePaginas ? hrefDasProvidencias(filtro, pagina.pagina + 1) : undefined,
  };
}
