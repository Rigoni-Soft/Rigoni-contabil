import type {
  ConcluirFichaInput,
  ConcluirFichaOutput,
  ConcluirFichaPort,
} from "@/modules/fichas/application/ports/in/concluir-ficha.provider";
import type { AplicadorDeFichaNoClientePort } from "@/modules/fichas/application/ports/out/aplicador-de-ficha-no-cliente.provider";
import type { DocumentoDaFichaRepository } from "@/modules/fichas/application/ports/out/documento-da-ficha.repository";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import type { NotificadorPort } from "@/modules/fichas/application/ports/out/notificador.provider";
import type { ProvidenciaRepository } from "@/modules/fichas/application/ports/out/providencia.repository";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import { lerProvidenciasDaFicha } from "@/modules/fichas/application/services/leitor-das-providencias-da-ficha.service";
import { notificando } from "@/modules/fichas/application/services/notificacao-da-transicao.service";
import type { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import { pendentesParaConcluir } from "@/modules/fichas/domain/services/providencias-da-ficha.service";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { cnpjValido } from "@/shared/kernel/cnpj";
import { err, ok, type Result } from "@/shared/kernel/result";

export class ConcluirFicha implements ConcluirFichaPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly fichas: FichaRepository,
    private readonly aplicador: AplicadorDeFichaNoClientePort,
    private readonly providencias: ProvidenciaRepository,
    private readonly documentos: DocumentoDaFichaRepository,
    private readonly notificador: NotificadorPort,
  ) {}

  async execute(input: ConcluirFichaInput): Promise<Result<ConcluirFichaOutput, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "concluir_ficha")) {
      return err(new ForbiddenError("Só o Societário conclui o formulário."));
    }
    if (!cnpjValido(input.cnpj)) {
      return err(new ValidationError("Informe um CNPJ válido.", { cnpj: ["CNPJ inválido."] }));
    }
    const lida = await this.fichas.buscarPorId(input.fichaId);
    if (!lida.ok) return lida;
    if (!lida.value) return err(new NotFoundError("Formulário não encontrado."));

    const concluida = lida.value.concluir(ator);
    if (!concluida.ok) return concluida;

    const cnpj = lida.value.conferirCnpjDeConclusao(input.cnpj);
    if (!cnpj.ok) return cnpj;

    const travadas = await this.providenciasQueTravam(lida.value);
    if (!travadas.ok) return travadas;
    if (travadas.value.length > 0) {
      return err(
        new ValidationError(`Faltam providências obrigatórias: ${travadas.value.join(", ")}.`, {
          providencias: travadas.value,
        }),
      );
    }
    return notificando(
      this.notificador,
      input.fichaId,
      this.aplicador.aplicar({
        fichaId: input.fichaId,
        tipo: concluida.value.tipo.valor,
        cnpj: cnpj.value,
        atorId: ator.id,
      }),
    );
  }

  private async providenciasQueTravam(ficha: Ficha): Promise<Result<string[], AppError>> {
    const lidas = await lerProvidenciasDaFicha(ficha, this.providencias, this.documentos);
    if (!lidas.ok) return lidas;
    return ok(pendentesParaConcluir(lidas.value).map((item) => item.nome));
  }
}
