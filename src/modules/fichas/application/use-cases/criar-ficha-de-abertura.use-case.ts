import type {
  CriarFichaDeAberturaOutput,
  CriarFichaDeAberturaPort,
} from "@/modules/fichas/application/ports/in/criar-ficha-de-abertura.provider";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { err, ok, type Result } from "@/shared/kernel/result";

export class CriarFichaDeAbertura implements CriarFichaDeAberturaPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly fichas: FichaRepository,
  ) {}

  async execute(): Promise<Result<CriarFichaDeAberturaOutput, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "criar_ficha_de_abertura")) {
      return err(new ForbiddenError("Só o Admin e o ADM criam formulário de abertura."));
    }

    const id = crypto.randomUUID();
    const ficha = Ficha.builder().comId(id).comTipo("abertura").comCriadaPor(ator.id).build();
    if (!ficha.ok) return ficha;

    const criada = await this.fichas.criar(ficha.value);
    if (!criada.ok) return criada;
    return ok({ id });
  }
}
