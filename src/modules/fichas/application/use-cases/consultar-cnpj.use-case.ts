import type { ConsultaDeCnpjDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { ConsultarCnpjPort } from "@/modules/fichas/application/ports/in/consultar-cnpj.provider";
import type { ConsultorDeCnpjPort } from "@/modules/fichas/application/ports/out/consultor-de-cnpj.provider";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { cnpjValido } from "@/shared/kernel/cnpj";
import { err, type Result } from "@/shared/kernel/result";

export class ConsultarCnpj implements ConsultarCnpjPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly consultor: ConsultorDeCnpjPort,
  ) {}

  async execute(cnpj: string): Promise<Result<ConsultaDeCnpjDto, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "preencher_ficha")) {
      return err(new ForbiddenError("Você não preenche formulário."));
    }
    const digitos = cnpj.replace(/\D/g, "");
    if (!cnpjValido(digitos)) return err(new ValidationError("CNPJ inválido."));
    return this.consultor.consultar(digitos);
  }
}
