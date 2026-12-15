import type {
  ConcluirFichaInput,
  ConcluirFichaOutput,
  ConcluirFichaPort,
} from "@/modules/fichas/application/ports/in/concluir-ficha.provider";
import type { AplicadorDeFichaNoClientePort } from "@/modules/fichas/application/ports/out/aplicador-de-ficha-no-cliente.provider";
import type { DocumentoDaFichaRepository } from "@/modules/fichas/application/ports/out/documento-da-ficha.repository";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import type { ProvidenciaRepository } from "@/modules/fichas/application/ports/out/providencia.repository";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import type { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import {
  montarProvidencias,
  pendentesParaConcluir,
} from "@/modules/fichas/domain/services/providencias-da-ficha.service";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import type { TipoDeFichaDoCatalogo } from "@/shared/kernel/catalogo-de-providencias";
import { cnpjValido, normalizarCnpj } from "@/shared/kernel/cnpj";
import { err, ok, type Result } from "@/shared/kernel/result";

export class ConcluirFicha implements ConcluirFichaPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly fichas: FichaRepository,
    private readonly aplicador: AplicadorDeFichaNoClientePort,
    private readonly providencias: ProvidenciaRepository,
    private readonly documentos: DocumentoDaFichaRepository,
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

    const cnpjDaFicha = lida.value.passos.empresa?.cnpj;
    if (
      (concluida.value.tipo.valor === "transferencia" ||
        concluida.value.tipo.valor === "alteracao") &&
      normalizarCnpj(typeof cnpjDaFicha === "string" ? cnpjDaFicha : "") !==
        normalizarCnpj(input.cnpj)
    ) {
      return err(
        new ValidationError("O CNPJ é o do formulário.", {
          cnpj: ["Use o CNPJ informado no formulário."],
        }),
      );
    }

    const travadas = await this.providenciasQueTravam(lida.value);
    if (!travadas.ok) return travadas;
    if (travadas.value.length > 0) {
      return err(
        new ValidationError(`Faltam providências obrigatórias: ${travadas.value.join(", ")}.`, {
          providencias: travadas.value,
        }),
      );
    }
    return this.aplicador.aplicar({
      fichaId: input.fichaId,
      tipo: concluida.value.tipo.valor,
      cnpj: normalizarCnpj(input.cnpj),
      atorId: ator.id,
    });
  }

  private async providenciasQueTravam(ficha: Ficha): Promise<Result<string[], AppError>> {
    const lidas = await this.providencias.lerDaFicha(ficha.id);
    if (!lidas.ok) return lidas;
    const anexados = await this.documentos.listar(ficha.id);
    if (!anexados.ok) return anexados;

    const montadas = montarProvidencias(
      lidas.value.catalogo,
      ficha.tipo.valor as TipoDeFichaDoCatalogo,
      ficha.passos,
      lidas.value.registros,
      anexados.value.map((documento) => documento.categoria),
    );
    return ok(pendentesParaConcluir(montadas).map((item) => item.nome));
  }
}
