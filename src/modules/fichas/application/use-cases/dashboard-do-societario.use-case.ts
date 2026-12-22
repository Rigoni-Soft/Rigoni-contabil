import {
  LIMITE_MAXIMO_DE_EMPRESAS_POR_PAGINA,
  type ConsultaDeProvidenciasEmAbertoDto,
  type ContagensDoDashboardDoSocietarioDto,
  type PaginaDeProvidenciasEmAbertoDto,
} from "@/modules/fichas/application/dtos/dashboard-do-societario.dto";
import type {
  ListarProvidenciasEmAbertoPort,
  ObterContagensDoDashboardDoSocietarioPort,
} from "@/modules/fichas/application/ports/in/dashboard-do-societario.provider";
import type { DashboardDoSocietarioRepository } from "@/modules/fichas/application/ports/out/dashboard-do-societario.repository";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { err, type Result } from "@/shared/kernel/result";

const LIMITE_PADRAO = 10;
const SEM_PERMISSAO = "Só o Admin, o ADM e o Societário veem o dashboard do Societário.";

export class ObterContagensDoDashboardDoSocietario implements ObterContagensDoDashboardDoSocietarioPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly dashboard: DashboardDoSocietarioRepository,
  ) {}

  async execute(): Promise<Result<ContagensDoDashboardDoSocietarioDto, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "ver_ficha")) return err(new ForbiddenError(SEM_PERMISSAO));
    return this.dashboard.contagens();
  }
}

export class ListarProvidenciasEmAberto implements ListarProvidenciasEmAbertoPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly dashboard: DashboardDoSocietarioRepository,
  ) {}

  async execute(
    consulta: Partial<ConsultaDeProvidenciasEmAbertoDto>,
  ): Promise<Result<PaginaDeProvidenciasEmAbertoDto, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "ver_ficha")) return err(new ForbiddenError(SEM_PERMISSAO));
    const pagina = consulta.pagina ?? 1;
    const limite = consulta.limite ?? LIMITE_PADRAO;
    if (!Number.isInteger(pagina) || pagina < 1) {
      return err(new ValidationError("A página precisa ser um número a partir de 1."));
    }
    if (!Number.isInteger(limite) || limite < 1 || limite > LIMITE_MAXIMO_DE_EMPRESAS_POR_PAGINA) {
      return err(
        new ValidationError(
          `Peça de 1 a ${LIMITE_MAXIMO_DE_EMPRESAS_POR_PAGINA} empresas por página.`,
        ),
      );
    }
    return this.dashboard.providenciasEmAberto({ filtro: consulta.filtro ?? null, pagina, limite });
  }
}
