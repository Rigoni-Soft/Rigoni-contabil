import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok, type Result } from "@/shared/kernel/result";

export const TIPOS_DE_FICHA = ["abertura", "alteracao", "baixa", "transferencia"] as const;
export type TipoDeFichaValor = (typeof TIPOS_DE_FICHA)[number];

export class TipoDeFicha {
  private constructor(private readonly props: { valor: TipoDeFichaValor }) {}

  static criar(entrada: string): Result<TipoDeFicha, ValidationError> {
    if (!TIPOS_DE_FICHA.includes(entrada as TipoDeFichaValor)) {
      return err(new ValidationError(`Tipo de formulário inválido: ${entrada}`));
    }
    return ok(new TipoDeFicha({ valor: entrada as TipoDeFichaValor }));
  }

  get valor(): TipoDeFichaValor {
    return this.props.valor;
  }
}
