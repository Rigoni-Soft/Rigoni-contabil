import type {
  EnviarFichaInput,
  EnviarFichaPort,
} from "@/modules/fichas/application/ports/in/enviar-ficha.provider";
import type { CnpjEmUsoRepository } from "@/modules/fichas/application/ports/out/cnpj-em-uso.repository";
import type { DocumentoDaFichaRepository } from "@/modules/fichas/application/ports/out/documento-da-ficha.repository";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import type { NotificadorPort } from "@/modules/fichas/application/ports/out/notificador.provider";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import type { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import { recusaDoCnpjEmUso } from "@/modules/fichas/domain/services/cnpj-em-uso.service";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { normalizarCnpj } from "@/shared/kernel/cnpj";
import { err, ok, type Result } from "@/shared/kernel/result";

export const MENSAGEM_SEM_DOCUMENTO_DE_MUDANCA = "Anexe o documento de mudança de escritório.";

export class EnviarFicha implements EnviarFichaPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly fichas: FichaRepository,
    private readonly notificador: NotificadorPort,
    private readonly documentos: DocumentoDaFichaRepository,
    private readonly cnpjs: CnpjEmUsoRepository,
  ) {}

  async execute(input: EnviarFichaInput): Promise<Result<void, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "preencher_ficha")) {
      return err(new ForbiddenError("Você não envia formulário."));
    }

    const lida = await this.fichas.buscarPorId(input.fichaId);
    if (!lida.ok) return lida;
    if (!lida.value) return err(new NotFoundError("Formulário não encontrado."));

    const enviada = lida.value.enviar(ator);
    if (!enviada.ok) return enviada;

    const barrada = await this.barrarTransferencia(lida.value);
    if (!barrada.ok) return barrada;

    const gravada = await this.fichas.enviar(input.fichaId);
    if (!gravada.ok) return gravada;

    const notificada = await this.notificador.notificar({
      tipo: "ficha_enviada",
      fichaId: input.fichaId,
    });
    if (!notificada.ok) {
      console.error("Falha ao notificar o envio da Ficha", input.fichaId, notificada.error);
    }
    return ok(undefined);
  }

  /** A transferência só sai com o documento de mudança e com um CNPJ que ainda é de ninguém. */
  private async barrarTransferencia(ficha: Ficha): Promise<Result<void, AppError>> {
    if (ficha.tipo.valor !== "transferencia") return ok(undefined);

    const anexados = await this.documentos.listar(ficha.id);
    if (!anexados.ok) return anexados;
    if (!anexados.value.some((doc) => doc.categoria === "documento_de_mudanca_de_escritorio")) {
      return err(new ValidationError(MENSAGEM_SEM_DOCUMENTO_DE_MUDANCA));
    }

    const cnpj = ficha.passos.empresa?.cnpj;
    const onde = await this.cnpjs.onde(
      normalizarCnpj(typeof cnpj === "string" ? cnpj : ""),
      ficha.id,
    );
    if (!onde.ok) return onde;
    const recusa = recusaDoCnpjEmUso(onde.value);
    return recusa ? err(recusa) : ok(undefined);
  }
}
