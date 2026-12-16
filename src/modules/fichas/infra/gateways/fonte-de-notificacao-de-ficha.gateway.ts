import type {
  ApresentacaoDaNotificacao,
  FonteDeNotificacaoPort,
  NotificacaoParaApresentar,
} from "@/shared/kernel/notificacoes";
import { ROTA_FICHAS } from "@/shared/kernel/rotas";

export class FonteDeNotificacaoDeFicha implements FonteDeNotificacaoPort {
  readonly tipos = ["formulario_devolvido", "formulario_confirmado"];

  apresentar({ tipo, fichaId, mensagem }: NotificacaoParaApresentar): ApresentacaoDaNotificacao {
    const href = `${ROTA_FICHAS}/${fichaId}`;
    if (tipo === "formulario_confirmado") {
      return {
        titulo: mensagem ? `Para verificar. ${mensagem}` : "Formulário para verificar",
        href,
      };
    }
    return {
      titulo: mensagem ? `Formulário devolvido: ${mensagem}` : "Formulário devolvido",
      href,
    };
  }
}
