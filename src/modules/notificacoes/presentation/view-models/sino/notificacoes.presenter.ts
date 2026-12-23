import type { NotificacaoDoSino } from "@/presentation/components/molecules/item-de-notificacao.component";
import type { NotificacaoDto } from "@/modules/notificacoes/application/dtos/notificacao.dto";
import { FUSO_DE_NEGOCIO } from "@/shared/kernel/mes-atual";

export type { NotificacaoDoSino };

const QUANDO = new Intl.DateTimeFormat("pt-BR", {
  timeZone: FUSO_DE_NEGOCIO,
  dateStyle: "short",
  timeStyle: "short",
});

export function notificacaoParaView(notificacao: NotificacaoDto): NotificacaoDoSino {
  return {
    id: notificacao.id,
    titulo: notificacao.titulo,
    detalhes: notificacao.detalhes,
    quando: QUANDO.format(new Date(notificacao.criadoEm)),
    visto: notificacao.vistoEm !== null,
    href: notificacao.href,
  };
}

export function anuncioDeNotificacoes(naoVistas: number): string {
  return `${naoVistas} ${naoVistas === 1 ? "notificação não vista" : "notificações não vistas"}`;
}
