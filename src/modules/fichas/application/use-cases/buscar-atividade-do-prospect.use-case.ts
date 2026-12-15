import type { AtividadeSugeridaDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { AbrirLinkDoProspectPort } from "@/modules/fichas/application/ports/in/abrir-link-do-prospect.provider";
import type { BuscarAtividadeDoProspectPort } from "@/modules/fichas/application/ports/in/buscar-atividade-do-prospect.provider";
import type { BuscaDeAtividadesPort } from "@/modules/fichas/application/ports/out/busca-de-atividades.provider";
import { INDISPONIVEL } from "@/modules/fichas/application/services/escrita-pelo-link.service";
import type { AppError } from "@/shared/errors/app.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { err, ok, type Result } from "@/shared/kernel/result";

export class BuscarAtividadeDoProspect implements BuscarAtividadeDoProspectPort {
  constructor(
    private readonly link: AbrirLinkDoProspectPort,
    private readonly busca: BuscaDeAtividadesPort,
  ) {}

  async execute({
    token,
    termo,
  }: {
    token: string;
    termo: string;
  }): Promise<Result<AtividadeSugeridaDto[], AppError>> {
    const aberta = await this.link.execute(token);
    if (!aberta.ok) return aberta;
    if (aberta.value.situacao !== "aberta") return err(new NotFoundError(INDISPONIVEL));
    const achadas = await this.busca.execute(termo);
    if (!achadas.ok) return achadas;
    return ok(
      achadas.value
        .flatMap((grupo) => grupo.itens)
        .map((item) => ({ cnae: item.id, descricao: item.titulo })),
    );
  }
}
