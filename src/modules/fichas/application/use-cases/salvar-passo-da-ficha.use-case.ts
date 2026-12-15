import type {
  SalvarPassoDaFichaInput,
  SalvarPassoDaFichaOutput,
  SalvarPassoDaFichaPort,
} from "@/modules/fichas/application/ports/in/salvar-passo-da-ficha.provider";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import { PassoDaFicha } from "@/modules/fichas/domain/value-objects/passo-da-ficha.vo";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { err, ok, type Result } from "@/shared/kernel/result";

export class SalvarPassoDaFicha implements SalvarPassoDaFichaPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly fichas: FichaRepository,
  ) {}

  async execute(
    input: SalvarPassoDaFichaInput,
  ): Promise<Result<SalvarPassoDaFichaOutput, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "preencher_ficha")) {
      return err(new ForbiddenError("Você não preenche formulário."));
    }
    const passo = PassoDaFicha.criar(input.passo);
    if (!passo.ok) return passo;
    if (passo.value.valor === "valores" && !pode(ator, "ver_valores_da_ficha")) {
      return err(new ForbiddenError("Só o Admin e o ADM preenchem os valores."));
    }

    const lida = await this.fichas.buscarPorId(input.fichaId);
    if (!lida.ok) return lida;
    if (!lida.value) return err(new NotFoundError("Formulário não encontrado."));

    const alterada = lida.value.salvarPasso(ator, passo.value, input.dados);
    if (!alterada.ok) return alterada;

    const salvo = await this.fichas.salvarPasso(input.fichaId, passo.value.valor, input.dados);
    if (!salvo.ok) return salvo;
    return ok({ pendenciasParaEnviar: alterada.value.pendenciasParaEnviar() });
  }
}
