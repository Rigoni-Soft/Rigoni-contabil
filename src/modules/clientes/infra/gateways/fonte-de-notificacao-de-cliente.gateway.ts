import type {
  ApresentacaoDaNotificacao,
  FonteDeNotificacaoPort,
  NotificacaoParaApresentar,
} from "@/shared/kernel/notificacoes";

const TITULOS: Record<string, string> = {
  novo_cliente: "Novo Cliente no Cadastro operacional",
  nova_alteracao: "Nova Alteração contratual",
};

export class FonteDeNotificacaoDeCliente implements FonteDeNotificacaoPort {
  readonly tipos = Object.keys(TITULOS);

  apresentar(notificacao: NotificacaoParaApresentar): ApresentacaoDaNotificacao {
    const numero = notificacao.tipo === "nova_alteracao" ? notificacao.alteracaoNumero : null;
    const cliente = `/clientes/${notificacao.clienteId}`;
    const titulo = notificacao.mensagem ?? TITULOS[notificacao.tipo];
    return {
      titulo: numero === null ? titulo : `${titulo} nº ${numero}`,
      href: numero === null ? cliente : `${cliente}?alteracao=${numero}`,
    };
  }
}
