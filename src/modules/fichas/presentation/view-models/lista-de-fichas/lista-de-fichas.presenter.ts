import type { FichaResumoDto } from "@/modules/fichas/application/dtos/ficha.dto";
import {
  quandoFormatado,
  rotuloDoEstado,
  rotuloDoTipo,
} from "@/modules/fichas/presentation/view-models/ficha/ficha.presenter";
import { ROTA_FICHAS } from "@/shared/kernel/rotas";

export { ROTA_FICHAS };
export const ROTA_NOVA_FICHA = `${ROTA_FICHAS}/nova`;

export const hrefDaFicha = (id: string): string => `${ROTA_FICHAS}/${id}`;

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
