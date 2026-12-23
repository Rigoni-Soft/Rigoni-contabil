import type {
  ApresentacaoDaNotificacao,
  FonteDeNotificacaoPort,
  NotificacaoParaApresentar,
} from "@/shared/kernel/notificacoes";
import { ROTA_FICHAS } from "@/shared/kernel/rotas";
import { SETOR_SOCIETARIO } from "@/shared/kernel/setores";

const TITULOS: Readonly<Record<string, string>> = {
  formulario_link_gerado: "Link do prospect gerado",
  formulario_enviado_pelo_prospect: "Enviado pelo prospect",
  formulario_enviado_ao_adm: "Para completar",
  formulario_para_confirmar: "Aguardando confirmação",
  formulario_confirmado: "Formulário confirmado",
  formulario_devolvido: "Formulário devolvido",
  formulario_cancelamento_pedido: "Pedido de cancelamento",
  formulario_cancelamento_anuido: "Cancelamento anuído",
  formulario_cancelamento_negado: "Cancelamento negado",
};

export class FonteDeNotificacaoDeFicha implements FonteDeNotificacaoPort {
  readonly tipos = Object.keys(TITULOS);

  apresentar(
    { tipo, fichaId, mensagem }: NotificacaoParaApresentar,
    ator: { setor: string },
  ): ApresentacaoDaNotificacao {
    const titulo =
      tipo === "formulario_confirmado" && ator.setor === SETOR_SOCIETARIO
        ? "Para verificar"
        : TITULOS[tipo];
    const separador = tipo === "formulario_devolvido" ? ": " : ". ";
    return {
      titulo: mensagem ? `${titulo}${separador}${mensagem}` : titulo,
      href: `${ROTA_FICHAS}/${fichaId}`,
    };
  }
}
