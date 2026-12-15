import type { EnderecoPorCepDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { ConsultarCepPort } from "@/modules/fichas/application/ports/in/consultar-cep.provider";
import type { ConsultorDeCepPort } from "@/modules/fichas/application/ports/out/consultor-de-cep.provider";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { err, type Result } from "@/shared/kernel/result";

export class ConsultarCep implements ConsultarCepPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly consultor: ConsultorDeCepPort,
  ) {}

  async execute(cep: string): Promise<Result<EnderecoPorCepDto, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "preencher_ficha")) {
      return err(new ForbiddenError("Você não preenche formulário."));
    }
    const digitos = cep.replace(/\D/g, "");
    if (digitos.length !== 8) return err(new ValidationError("CEP inválido."));
    return this.consultor.consultar(digitos);
  }
}
