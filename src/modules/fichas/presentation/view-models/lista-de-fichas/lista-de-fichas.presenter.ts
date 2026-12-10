import type { FichaResumoDto } from "@/modules/fichas/application/dtos/ficha.dto";
import {
  quandoFormatado,
  rotuloDoEstado,
  rotuloDoTipo,
} from "@/modules/fichas/presentation/view-models/ficha/ficha.presenter";
import type { ItemDaBusca } from "@/shared/kernel/busca";
import { ROTA_FICHAS } from "@/shared/kernel/rotas";

export const hrefDaFicha = (id: string): string => `${ROTA_FICHAS}/${id}`;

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
