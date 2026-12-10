import type {
  ApresentacaoDaNotificacao,
  FonteDeNotificacaoPort,
  NotificacaoParaApresentar,
} from "@/shared/kernel/notificacoes";

const TITULO_SEM_MEIO_DE_ENVIO = "Cliente sem meio de envio";

export class FonteDeNotificacaoDeAtendimento implements FonteDeNotificacaoPort {
  readonly tipos = ["sem_meio_de_envio"];

  apresentar(notificacao: NotificacaoParaApresentar): ApresentacaoDaNotificacao {
    return {
      titulo: notificacao.mensagem ?? TITULO_SEM_MEIO_DE_ENVIO,
      href: `/clientes/${notificacao.clienteId}`,
    };
  }
}
