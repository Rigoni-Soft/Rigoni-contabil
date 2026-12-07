import type {
  CarteiraSemResponsavelPort,
  ClienteSemResponsavelDto,
  PaginaSemResponsavelDto,
} from "@/modules/clientes/application/ports/in/carteira-sem-responsavel.provider";
import type {
  CarteiraSemResponsavelQueryPort,
  LinhaSemResponsavelRow,
  NomesDeAtoresPort,
} from "@/modules/clientes/application/ports/out/carteira-sem-responsavel.provider";
import type { SessaoPort } from "@/modules/clientes/application/ports/out/sessao.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { TAMANHO_DA_PAGINA } from "@/shared/kernel/paginacao-por-cursor";
import { podeVerSemResponsavel } from "@/shared/kernel/responsavel";
import { err, ok, type Result } from "@/shared/kernel/result";

const RECUSA = "Só o Líder do Setor e o Admin veem os Clientes sem Responsável.";

function paraDto(
  { retiradoPorId, ...linha }: LinhaSemResponsavelRow,
  nomes: Record<string, string>,
): ClienteSemResponsavelDto {
  return { ...linha, retiradoPor: retiradoPorId ? (nomes[retiradoPorId] ?? null) : null };
}

export class CarteiraSemResponsavel implements CarteiraSemResponsavelPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly carteira: CarteiraSemResponsavelQueryPort,
    private readonly nomes: NomesDeAtoresPort,
  ) {}

  async contar(setor: string): Promise<Result<number, AppError>> {
    if (!(await this.podeVer(setor))) return err(new ForbiddenError(RECUSA));
    return this.carteira.contar(setor);
  }

  async listarPagina(
    setor: string,
    pagina: number,
  ): Promise<Result<PaginaSemResponsavelDto, AppError>> {
    const total = await this.contar(setor);
    if (!total.ok) return total;

    const totalDePaginas = Math.max(1, Math.ceil(total.value / TAMANHO_DA_PAGINA));
    const pedida = Math.min(Math.max(1, Math.trunc(pagina) || 1), totalDePaginas);
    const lidas = await this.carteira.listarPagina(setor, pedida, TAMANHO_DA_PAGINA);
    if (!lidas.ok) return lidas;

    const ids = lidas.value.flatMap(({ retiradoPorId }) => retiradoPorId ?? []);
    const nomes = await this.nomes.execute(ids);
    if (!nomes.ok) return nomes;

    return ok({
      linhas: lidas.value.map((linha) => paraDto(linha, nomes.value)),
      pagina: pedida,
      totalDePaginas,
      total: total.value,
    });
  }

  async setoresDoCliente(clienteId: string): Promise<Result<string[], AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !podeVerSemResponsavel(ator.papel, ator.setor, ator.setor)) {
      return err(new ForbiddenError(RECUSA));
    }
    return this.carteira.setoresDoCliente(clienteId);
  }

  private async podeVer(setor: string): Promise<boolean> {
    const ator = await this.sessao.usuarioAtual();
    return !!ator && podeVerSemResponsavel(ator.papel, ator.setor, setor);
  }
}
