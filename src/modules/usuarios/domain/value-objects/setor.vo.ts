import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok, type Result } from "@/shared/kernel/result";
import { ehSetor, type SetorSlug } from "@/shared/kernel/setores";

export type { SetorSlug };

/** Slug de Setor: o formato é validado aqui; existência e estado ativo são do caso de uso e da chave estrangeira. */
export class Setor {
  private constructor(private readonly props: { slug: SetorSlug }) {}

  static criar(entrada: string): Result<Setor, ValidationError> {
    if (!ehSetor(entrada)) {
      return err(new ValidationError(`Setor inválido: ${entrada}`));
    }
    return ok(new Setor({ slug: entrada }));
  }

  get slug(): SetorSlug {
    return this.props.slug;
  }
}
