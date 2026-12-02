import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok, type Result } from "@/shared/kernel/result";
import { UUID_REGEX } from "@/shared/kernel/uuid";

export class AtorId {
  private constructor(private readonly props: { valor: string }) {}

  static criar(entrada: string): Result<AtorId, ValidationError> {
    if (!UUID_REGEX.test(entrada)) return err(new ValidationError(`Ator inválido: ${entrada}`));
    return ok(new AtorId({ valor: entrada }));
  }

  get valor(): string {
    return this.props.valor;
  }
}
