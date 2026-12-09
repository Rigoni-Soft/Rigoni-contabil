import type { TipoDeNotificacaoValor } from "@/modules/notificacoes/domain/value-objects/tipo-de-notificacao.vo";

export type TipoDeNotificacao = TipoDeNotificacaoValor;

export type NotificacaoDto = {
  id: string;
  tipo: TipoDeNotificacao;
  clienteId: string | null;
  alteracaoId: string | null;
  alteracaoNumero: number | null;
  mensagem: string | null;
  regime: string | null;
  setor: string | null;
  criadoEm: string;
  vistoEm: string | null;
  titulo: string;
  href: string;
};

export type NotificacaoCrua = Omit<NotificacaoDto, "titulo" | "href">;

export type CursorDeNotificacao = { visto: boolean; criadoEm: string; id: string };

export type PaginaDeNotificacoes = {
  itens: NotificacaoDto[];
  proximoCursor: CursorDeNotificacao | null;
};
