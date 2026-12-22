import type { FichaResumoDto } from "@/modules/fichas/application/dtos/ficha.dto";
import {
  quandoFormatado,
  rotuloDoEstado,
  rotuloDoTipo,
} from "@/modules/fichas/presentation/view-models/ficha/ficha.presenter";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import type { ItemDaBusca } from "@/shared/kernel/busca";
import { ROTA_FICHAS } from "@/shared/kernel/rotas";

export const hrefDaFicha = (id: string): string => `${ROTA_FICHAS}/${id}`;
export const hrefDaFila = (id: string): string => `${ROTA_FICHAS}?fila=${id}`;
export const hrefDeProvidenciar = (id: string): string => `${hrefDaFicha(id)}/providencias`;

export type Fila = {
  id:
    | "completar"
    | "confirmar"
    | "devolvidos"
    | "confirmados"
    | "aberturas"
    | "transferencias"
    | "alteracoes"
    | "baixas"
    | "para-concluir"
    | "pedidos-a-anuir";
  titulo: string;
  estados: string[];
  tipo?: string;
  comPedidoDeCancelamento?: boolean;
};

const PARA_COMPLETAR: Fila = {
  id: "completar",
  titulo: "Para completar",
  estados: ["em_complemento_do_adm", "enviada"],
};
const AGUARDANDO_CONFIRMACAO: Fila = {
  id: "confirmar",
  titulo: "Aguardando confirmação",
  estados: ["aguardando_confirmacao"],
};

const PENDENTES_DO_SOCIETARIO: Fila[] = [
  { id: "aberturas", titulo: "Aberturas pendentes", estados: ["confirmada"], tipo: "abertura" },
  {
    id: "transferencias",
    titulo: "Transferências pendentes",
    estados: ["confirmada"],
    tipo: "transferencia",
  },
  { id: "alteracoes", titulo: "Alterações pendentes", estados: ["confirmada"], tipo: "alteracao" },
  { id: "baixas", titulo: "Baixas pendentes", estados: ["confirmada"], tipo: "baixa" },
];
const DEVOLVIDOS: Fila = { id: "devolvidos", titulo: "Devolvidos", estados: ["devolvida"] };
const CONFIRMADOS: Fila = { id: "confirmados", titulo: "Confirmados", estados: ["confirmada"] };

export function filasDoAtor(ator: { papel: string; setor: string }): Fila[] {
  if (ator.papel === "admin") return [AGUARDANDO_CONFIRMACAO, DEVOLVIDOS, CONFIRMADOS];
  if (pode(ator, "completar_ficha")) return [PARA_COMPLETAR, DEVOLVIDOS, CONFIRMADOS];
  return pode(ator, "concluir_ficha") ? PENDENTES_DO_SOCIETARIO : [];
}

export const PARA_CONCLUIR: Fila = {
  id: "para-concluir",
  titulo: "Formulários para concluir",
  estados: ["confirmada"],
};
export const PEDIDOS_A_ANUIR: Fila = {
  id: "pedidos-a-anuir",
  titulo: "Pedidos de cancelamento a anuir",
  estados: ["confirmada"],
  comPedidoDeCancelamento: true,
};

export function filasDeAtalho(ator: { papel: string; setor: string }): Fila[] {
  if (ator.papel !== "admin" && !pode(ator, "concluir_ficha")) return [];
  return pode(ator, "anuir_cancelamento_da_ficha")
    ? [PARA_CONCLUIR, PEDIDOS_A_ANUIR]
    : [PARA_CONCLUIR];
}

export function cardsDasFilas(filas: Fila[], fichasPorFila: FichaResumoDto[][]) {
  return filas.map(({ id, titulo }, indice) => ({
    id,
    titulo,
    quantidade: fichasPorFila[indice]?.length ?? 0,
    href: hrefDaFila(id),
  }));
}

export function fichasDaBusca(itens: ItemDaBusca[], trabalhaAsPendentes = false) {
  return itens.map((item) => ({
    id: item.id,
    href: hrefDaFicha(item.id),
    acoes:
      trabalhaAsPendentes && item.dados?.estado === "confirmada"
        ? acoesDoSocietario({ id: item.id, verificada: item.dados.verificada === "sim" })
        : undefined,
    nome: item.titulo,
    tipo: rotuloDoTipo(item.dados?.tipo ?? ""),
    estado: rotuloDoEstado(item.dados?.estado ?? ""),
  }));
}

function acoesDoSocietario(ficha: Pick<FichaResumoDto, "id" | "verificada">) {
  return {
    hrefDeVerificar: hrefDaFicha(ficha.id),
    hrefDeProvidenciar: ficha.verificada ? hrefDeProvidenciar(ficha.id) : undefined,
  };
}

export function fichasDaLista(resumos: FichaResumoDto[], trabalhaAsPendentes = false) {
  return resumos.map((ficha) => ({
    id: ficha.id,
    href: hrefDaFicha(ficha.id),
    acoes:
      trabalhaAsPendentes && ficha.estado === "confirmada" ? acoesDoSocietario(ficha) : undefined,
    nome: ficha.nome ?? "Sem nome ainda",
    tipo: rotuloDoTipo(ficha.tipo),
    estado: rotuloDoEstado(ficha.estado),
    atualizadaEm: quandoFormatado(ficha.atualizadaEm),
  }));
}
