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

export type Fila = {
  id: "completar" | "confirmar" | "concluir" | "devolvidos" | "confirmados";
  titulo: string;
  estados: string[];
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

const PARA_CONCLUIR: Fila = { id: "concluir", titulo: "Para concluir", estados: ["confirmada"] };
const DEVOLVIDOS: Fila = { id: "devolvidos", titulo: "Devolvidos", estados: ["devolvida"] };
const CONFIRMADOS: Fila = { id: "confirmados", titulo: "Confirmados", estados: ["confirmada"] };

export function filasDoAtor(ator: { papel: string; setor: string }): Fila[] {
  if (ator.papel === "admin") return [AGUARDANDO_CONFIRMACAO, DEVOLVIDOS, CONFIRMADOS];
  if (pode(ator, "completar_ficha")) return [PARA_COMPLETAR, DEVOLVIDOS, CONFIRMADOS];
  return pode(ator, "concluir_ficha") ? [PARA_CONCLUIR] : [];
}

export function cardsDasFilas(filas: Fila[], fichasPorFila: FichaResumoDto[][]) {
  return filas.map(({ id, titulo }, indice) => ({
    id,
    titulo,
    quantidade: fichasPorFila[indice]?.length ?? 0,
    href: `${ROTA_FICHAS}?fila=${id}`,
  }));
}

export function fichasDaBusca(itens: ItemDaBusca[]) {
  return itens.map((item) => ({
    id: item.id,
    href: hrefDaFicha(item.id),
    nome: item.titulo,
    tipo: rotuloDoTipo(item.dados?.tipo ?? ""),
    estado: rotuloDoEstado(item.dados?.estado ?? ""),
  }));
}

export function fichasDaLista(resumos: FichaResumoDto[]) {
  return resumos.map((ficha) => ({
    id: ficha.id,
    href: hrefDaFicha(ficha.id),
    nome: ficha.nome ?? "Sem nome ainda",
    tipo: rotuloDoTipo(ficha.tipo),
    estado: rotuloDoEstado(ficha.estado),
    atualizadaEm: quandoFormatado(ficha.atualizadaEm),
  }));
}
