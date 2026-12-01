import type {
  ListarSetoresPort,
  SetoresListadosDto,
} from "@/modules/setores/application/ports/in/listar-setores.provider";
import type { RegistroDeErrosPort } from "@/modules/setores/application/ports/out/registro-de-erros.provider";
import type { SetorRepository } from "@/modules/setores/application/ports/out/setor.repository";
import { ordenarSetoresPorNome } from "@/modules/setores/domain/services/ordem-dos-setores.service";
import type { AppError } from "@/shared/errors/app.error";
import { ok, type Result } from "@/shared/kernel/result";

export class ListarSetores implements ListarSetoresPort {
  constructor(
    private readonly setores: SetorRepository,
    private readonly erros: RegistroDeErrosPort,
  ) {}

  async execute(): Promise<Result<SetoresListadosDto, AppError>> {
    const todos = await this.setores.listarTodos();
    if (!todos.ok) {
      this.erros.registrar("Falha ao ler os Setores.", todos.error);
      return todos;
    }

    const ativos = ordenarSetoresPorNome(todos.value.filter((s) => s.ativo));
    return ok({
      rotulos: Object.fromEntries(todos.value.map((s) => [s.slug, s.nome])),
      ativos: ativos.map(({ slug, nome, recepcao }) => ({ slug, nome, recepcao })),
      recepcao: ativos.find((s) => s.recepcao)?.slug ?? null,
    });
  }
}
