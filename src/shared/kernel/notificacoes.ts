type ChaveDosDados =
  | "origem"
  | "razaoSocial"
  | "cnpj"
  | "regime"
  | "dataDeInicio"
  | "dataDeFim"
  | "telefone"
  | "email"
  | "escritorioAntigo"
  | "regimeAnterior"
  | "regimeNovo"
  | "empresa"
  | "providencia"
  | "prazo";

export type DadosDaNotificacao = Partial<Record<ChaveDosDados, string>>;

export type NotificacaoParaApresentar = {
  tipo: string;
  clienteId: string | null;
  fichaId: string | null;
  alteracaoNumero: number | null;
  mensagem: string | null;
  regime: string | null;
  setor: string | null;
  dados: DadosDaNotificacao | null;
};

type AtorDaNotificacao = { papel: string; setor: string };

export type ApresentacaoDaNotificacao = { titulo: string; detalhes?: string; href: string };

export interface FonteDeNotificacaoPort {
  readonly tipos: readonly string[];
  apresentar(
    notificacao: NotificacaoParaApresentar,
    ator: AtorDaNotificacao,
  ): ApresentacaoDaNotificacao;
}
