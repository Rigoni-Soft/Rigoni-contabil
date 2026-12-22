import type { ProvidenciasDaFichaDto } from "@/modules/fichas/application/dtos/ficha.dto";
import { providenciaParaDto } from "@/modules/fichas/application/mappers/providencia.mapper";
import type { ListarProvidenciasDaFichaPort } from "@/modules/fichas/application/ports/in/listar-providencias-da-ficha.provider";
import type { DocumentoDaFichaRepository } from "@/modules/fichas/application/ports/out/documento-da-ficha.repository";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import type { ProvidenciaRepository } from "@/modules/fichas/application/ports/out/providencia.repository";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import { lerProvidenciasDaFicha } from "@/modules/fichas/application/services/leitor-das-providencias-da-ficha.service";
import { pendentesParaConcluir } from "@/modules/fichas/domain/services/providencias-da-ficha.service";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { hojeIso } from "@/shared/kernel/mes-atual";
import { err, ok, type Result } from "@/shared/kernel/result";

export class ListarProvidenciasDaFicha implements ListarProvidenciasDaFichaPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly fichas: FichaRepository,
    private readonly providencias: ProvidenciaRepository,
    private readonly documentos: DocumentoDaFichaRepository,
    private readonly hoje: () => string = hojeIso,
  ) {}

  async execute(fichaId: string): Promise<Result<ProvidenciasDaFichaDto, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "marcar_providencia")) {
      return err(new ForbiddenError("Só o Societário vê as providências."));
    }
    const lida = await this.fichas.buscarPorId(fichaId);
    if (!lida.ok) return lida;
    if (!lida.value) return err(new NotFoundError("Formulário não encontrado."));
    const montadas = await lerProvidenciasDaFicha(lida.value, this.providencias, this.documentos);
    if (!montadas.ok) return montadas;

    const hoje = this.hoje();
    return ok({
      providencias: montadas.value.map((item) => providenciaParaDto(item, hoje)),
      pendentesParaConcluir: pendentesParaConcluir(montadas.value).map((item) => item.nome),
    });
  }
}
