import type { TipoDeNotificacaoValor } from "@/modules/notificacoes/domain/value-objects/tipo-de-notificacao.vo";
import type { DadosDaNotificacao } from "@/shared/kernel/notificacoes";

export type NotificacaoDto = {
  id: string;
  tipo: TipoDeNotificacaoValor;
  clienteId: string | null;
  fichaId: string | null;
  alteracaoId: string | null;
  alteracaoNumero: number | null;
  mensagem: string | null;
  regime: string | null;
  setor: string | null;
  dados: DadosDaNotificacao | null;
  criadoEm: string;
  vistoEm: string | null;
  titulo: string;
  detalhes?: string;
  href: string;
};

export type NotificacaoCrua = Omit<NotificacaoDto, "titulo" | "detalhes" | "href">;

export type CursorDeNotificacao = { visto: boolean; criadoEm: string; id: string };

export type PaginaDeNotificacoes = {
  itens: NotificacaoDto[];
  proximoCursor: CursorDeNotificacao | null;
};
