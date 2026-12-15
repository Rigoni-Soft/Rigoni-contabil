import type {
  AtribuirAtividadeDaFichaInput,
  AtribuirAtividadeDaFichaOutput,
  AtribuirAtividadeDaFichaPort,
} from "@/modules/fichas/application/ports/in/atribuir-atividade-da-ficha.provider";
import type { AtividadeRepository } from "@/modules/fichas/application/ports/out/atividade.repository";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { err, ok, type Result } from "@/shared/kernel/result";

const CNAE_COM_SETE_DIGITOS = /^\d{7}$/;

export class AtribuirAtividadeDaFicha implements AtribuirAtividadeDaFichaPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly fichas: FichaRepository,
    private readonly atividades: AtividadeRepository,
  ) {}

  async execute(
    input: AtribuirAtividadeDaFichaInput,
  ): Promise<Result<AtribuirAtividadeDaFichaOutput, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "preencher_ficha")) {
      return err(new ForbiddenError("Você não preenche formulário."));
    }
    const cnae = input.cnae.replace(/\D/g, "");
    if (!CNAE_COM_SETE_DIGITOS.test(cnae)) return err(new ValidationError("CNAE inválido."));

    const lida = await this.fichas.buscarPorId(input.fichaId);
    if (!lida.ok) return lida;
    if (!lida.value) return err(new NotFoundError("Formulário não encontrado."));
    const escolhida = await this.atividades.buscarPorCnae(cnae);
    if (!escolhida.ok) return escolhida;
    if (!escolhida.value) return err(new NotFoundError("Atividade não encontrada."));

    const alterada = lida.value.atribuirAtividade(ator, escolhida.value, input.principal);
    if (!alterada.ok) return alterada;
    const salvo = await this.fichas.salvarPasso(
      input.fichaId,
      "atividade",
      alterada.value.passos.atividade ?? {},
    );
    if (!salvo.ok) return salvo;
    return ok({ atividades: alterada.value.atividades });
  }
}
