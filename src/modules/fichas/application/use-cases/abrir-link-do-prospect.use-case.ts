import type { FichaDoProspectDto } from "@/modules/fichas/application/dtos/prospect.dto";
import type { AbrirLinkDoProspectPort } from "@/modules/fichas/application/ports/in/abrir-link-do-prospect.provider";
import type { ProspectRepository } from "@/modules/fichas/application/ports/out/prospect.repository";
import { lerPeloToken } from "@/modules/fichas/application/services/escrita-pelo-link.service";
import { passosDoProspect } from "@/modules/fichas/domain/services/acesso-do-prospect.service";
import { TipoDeFicha } from "@/modules/fichas/domain/value-objects/tipo-de-ficha.vo";
import type { AppError } from "@/shared/errors/app.error";
import { ok, type Result } from "@/shared/kernel/result";

export class AbrirLinkDoProspect implements AbrirLinkDoProspectPort {
  constructor(
    private readonly prospects: ProspectRepository,
    private readonly agora: () => Date = () => new Date(),
  ) {}

  async execute(token: string): Promise<Result<FichaDoProspectDto, AppError>> {
    const lida = await lerPeloToken(this.prospects, token, this.agora());
    if (!lida.ok) return lida;
    if (!lida.value) return ok({ situacao: "indisponivel" });
    const { ficha, situacao } = lida.value;
    if (situacao === "recebida") return ok({ situacao });
    const tipo = TipoDeFicha.criar(ficha.tipo);
    if (!tipo.ok) return tipo;
    return ok({
      situacao,
      tipo: tipo.value.valor,
      aceitou: ficha.aceitou,
      nome: ficha.nome ?? "",
      contato: ficha.contato ?? "",
      passos: ficha.aceitou ? passosDoProspect(tipo.value.valor, ficha.passos) : {},
      documentos: ficha.aceitou ? ficha.documentos : [],
    });
  }
}
