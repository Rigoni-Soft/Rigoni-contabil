import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok, type Result } from "@/shared/kernel/result";

export const TIPOS_DE_NOTIFICACAO = [
  "novo_cliente",
  "nova_alteracao",
  "sem_meio_de_envio",
  "responsavel_atribuido",
  "responsavel_retirado",
  "resumo_de_atribuicao",
  "resumo_de_retirada",
] as const;
export type TipoDeNotificacaoValor = (typeof TIPOS_DE_NOTIFICACAO)[number];

export class TipoDaNotificacao {
  private constructor(private readonly props: { valor: TipoDeNotificacaoValor }) {}

  static criar(entrada: string): Result<TipoDaNotificacao, ValidationError> {
    if (!TIPOS_DE_NOTIFICACAO.includes(entrada as TipoDeNotificacaoValor)) {
      return err(new ValidationError(`Tipo de Notificação inválido: ${entrada}`));
    }
    return ok(new TipoDaNotificacao({ valor: entrada as TipoDeNotificacaoValor }));
  }

  get valor(): TipoDeNotificacaoValor {
    return this.props.valor;
  }
}
