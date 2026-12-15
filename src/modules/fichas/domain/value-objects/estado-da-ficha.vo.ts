import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok, type Result } from "@/shared/kernel/result";

export const ESTADOS_DA_FICHA = [
  "rascunho",
  "enviada",
  "em_complemento_do_adm",
  "aguardando_confirmacao",
  "confirmada",
  "concluida",
  "devolvida",
  "cancelada",
] as const;
export type EstadoDaFichaValor = (typeof ESTADOS_DA_FICHA)[number];

export class EstadoDaFicha {
  private constructor(private readonly props: { valor: EstadoDaFichaValor }) {}

  static criar(entrada: string): Result<EstadoDaFicha, ValidationError> {
    if (!ESTADOS_DA_FICHA.includes(entrada as EstadoDaFichaValor)) {
      return err(new ValidationError(`Estado do formulário inválido: ${entrada}`));
    }
    return ok(new EstadoDaFicha({ valor: entrada as EstadoDaFichaValor }));
  }

  get valor(): EstadoDaFichaValor {
    return this.props.valor;
  }

  get emRascunho(): boolean {
    return this.props.valor === "rascunho";
  }
}
