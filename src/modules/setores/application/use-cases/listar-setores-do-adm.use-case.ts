import type {
  ListarSetoresDoAdmPort,
  SetorDoAdmDto,
} from "@/modules/setores/application/ports/in/listar-setores-do-adm.provider";
import type { RegistroDeErrosPort } from "@/modules/setores/application/ports/out/registro-de-erros.provider";
import type { SessaoPort } from "@/modules/setores/application/ports/out/sessao.provider";
import type { SetoresDoAdmRepository } from "@/modules/setores/application/ports/out/setor.repository";
import { podeGerirSetores } from "@/modules/setores/domain/services/autorizacao-de-setores.service";
import { ordenarSetoresPorNome } from "@/modules/setores/domain/services/ordem-dos-setores.service";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { err, ok, type Result } from "@/shared/kernel/result";

export class ListarSetoresDoAdm implements ListarSetoresDoAdmPort {
  constructor(
    private readonly setores: SetoresDoAdmRepository,
    private readonly sessao: SessaoPort,
    private readonly erros: RegistroDeErrosPort,
  ) {}

  async execute(): Promise<Result<SetorDoAdmDto[], AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !podeGerirSetores(ator)) {
      return err(new ForbiddenError("Só o setor Administrativo vê a lista de Setores."));
    }

    const lidos = await this.setores.listarComPessoas();
    if (!lidos.ok) {
      this.erros.registrar("Falha ao ler os Setores do ADM.", lidos.error);
      return lidos;
    }
    return ok(ordenarSetoresPorNome(lidos.value));
  }
}
