import type {
  ApresentacaoDaNotificacao,
  FonteDeNotificacaoPort,
  NotificacaoParaApresentar,
} from "@/shared/kernel/notificacoes";
import { ROTA_FICHAS } from "@/shared/kernel/rotas";

export class FonteDeNotificacaoDeFicha implements FonteDeNotificacaoPort {
  readonly tipos = ["formulario_devolvido"];

  apresentar({ fichaId, mensagem }: NotificacaoParaApresentar): ApresentacaoDaNotificacao {
    return {
      titulo: mensagem ? `Formulário devolvido: ${mensagem}` : "Formulário devolvido",
      href: `${ROTA_FICHAS}/${fichaId}`,
    };
  }
}
