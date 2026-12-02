import type { RegistroDoFeedDto } from "@/modules/auditoria/application/dtos/registro-acao.dto";
import type {
  ListarRegistrosInput,
  ListarRegistrosPort,
} from "@/modules/auditoria/application/ports/in/listar-registros.provider";
import type { NomesDeAtoresPort } from "@/modules/auditoria/application/ports/out/nomes-de-atores.provider";
import type { RegistroAcaoRepository } from "@/modules/auditoria/application/ports/out/registro-acao.repository";
import type { SessaoPort } from "@/modules/auditoria/application/ports/out/sessao.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ATOR_DE_SISTEMA_ID, NOME_DO_ATOR_DE_SISTEMA } from "@/shared/kernel/ator-de-sistema";
import { err, ok, type Result } from "@/shared/kernel/result";

const LIMITE_FEED = 50;

const NOME_INDISPONIVEL = "Nome indisponível";

const OFFSET_DO_FUSO_DE_NEGOCIO = "-03:00";

function nomeSemLeitura(id: string): string {
  return id === ATOR_DE_SISTEMA_ID ? NOME_DO_ATOR_DE_SISTEMA : NOME_INDISPONIVEL;
}

function inicioDoDia(data: string): string {
  return new Date(`${data}T00:00:00.000${OFFSET_DO_FUSO_DE_NEGOCIO}`).toISOString();
}

function fimDoDia(data: string): string {
  return new Date(`${data}T23:59:59.999${OFFSET_DO_FUSO_DE_NEGOCIO}`).toISOString();
}

export class ListarRegistros implements ListarRegistrosPort {
  constructor(
    private readonly registros: RegistroAcaoRepository,
    private readonly sessao: SessaoPort,
    private readonly nomes: NomesDeAtoresPort,
  ) {}

  async execute(input: ListarRegistrosInput = {}): Promise<Result<RegistroDoFeedDto[], AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || ator.papel !== "admin") {
      return err(new ForbiddenError("Só Admin acessa o feed de auditoria."));
    }

    const registros = await this.registros.listar({
      limite: LIMITE_FEED,
      setor: input.setor,
      ator: input.ator,
      acao: input.acao,
      alvo: input.alvo,
      resultado: input.resultado,
      dataInicio: input.dataInicio ? inicioDoDia(input.dataInicio) : undefined,
      dataFim: input.dataFim ? fimDoDia(input.dataFim) : undefined,
    });
    if (!registros.ok) return registros;
    if (registros.value.length === 0) return ok([]);

    const atores = [...new Set(registros.value.map((registro) => registro.ator))];
    const nomes = await this.nomes.resolver(atores);
    const nomeDo = (id: string) => (nomes.ok ? nomes.value[id] : nomeSemLeitura(id));

    return ok(
      registros.value.map((registro) => ({ ...registro, atorNome: nomeDo(registro.ator) })),
    );
  }
}
