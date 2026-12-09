import { ValidationError } from "@/shared/errors/validation.error";
import { TAMANHO_MAXIMO_DE_EMAIL } from "@/shared/kernel/email";
import { err, ok, type Result } from "@/shared/kernel/result";

const FORMATO = /^[^@\s]+@[^@\s]+$/;

export class Email {
  private constructor(private readonly props: { valor: string }) {}

  static criar(entrada: string): Result<Email, ValidationError> {
    const valor = entrada.trim();
    if (valor.length > TAMANHO_MAXIMO_DE_EMAIL || !FORMATO.test(valor)) {
      return err(new ValidationError("e-mail inválido"));
    }
    return ok(new Email({ valor }));
  }

  get valor(): string {
    return this.props.valor;
  }
}
