export type NotificacaoParaApresentar = {
  tipo: string;
  clienteId: string | null;
  fichaId: string | null;
  alteracaoNumero: number | null;
  mensagem: string | null;
  regime: string | null;
  setor: string | null;
  dados: Record<string, string> | null;
};

type AtorDaNotificacao = { papel: string; setor: string };

export type ApresentacaoDaNotificacao = { titulo: string; href: string };

export interface FonteDeNotificacaoPort {
  readonly tipos: readonly string[];
  apresentar(
    notificacao: NotificacaoParaApresentar,
    ator: AtorDaNotificacao,
  ): ApresentacaoDaNotificacao;
}
