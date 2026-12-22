import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok, type Result } from "@/shared/kernel/result";

import { TIPOS_DE_FICHA, type TipoDeFichaValor } from "@/shared/kernel/tipos-de-ficha";

export { TIPOS_DE_FICHA, type TipoDeFichaValor };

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
