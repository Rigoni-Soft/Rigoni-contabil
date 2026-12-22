import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok, type Result } from "@/shared/kernel/result";

const PASSOS_DA_FICHA = [
  "empresa",
  "endereco",
  "atividade",
  "imovel",
  "contatos",
  "socios",
  "valores",
  "documentos",
  "baixa",
] as const;
export type PassoDaFichaValor = (typeof PASSOS_DA_FICHA)[number];

export class PassoDaFicha {
  private constructor(private readonly props: { valor: PassoDaFichaValor }) {}

  static criar(entrada: string): Result<PassoDaFicha, ValidationError> {
    if (!PASSOS_DA_FICHA.includes(entrada as PassoDaFichaValor)) {
      return err(new ValidationError(`Passo do formulário inválido: ${entrada}`));
    }
    return ok(new PassoDaFicha({ valor: entrada as PassoDaFichaValor }));
  }

  get valor(): PassoDaFichaValor {
    return this.props.valor;
  }
}
