import type { FichaDoProspectDto } from "@/modules/fichas/application/dtos/prospect.dto";
import type { AbrirLinkDoProspectPort } from "@/modules/fichas/application/ports/in/abrir-link-do-prospect.provider";
import type { ProspectRepository } from "@/modules/fichas/application/ports/out/prospect.repository";
import {
  passosDoProspect,
  situacaoDoProspect,
} from "@/modules/fichas/domain/services/acesso-do-prospect.service";
import { TipoDeFicha } from "@/modules/fichas/domain/value-objects/tipo-de-ficha.vo";
import type { AppError } from "@/shared/errors/app.error";
import { ok, type Result } from "@/shared/kernel/result";
import { FORMATO_DO_TOKEN, hashDoToken } from "@/shared/kernel/token-do-link";

export class AbrirLinkDoProspect implements AbrirLinkDoProspectPort {
  constructor(
    private readonly prospects: ProspectRepository,
    private readonly agora: () => Date = () => new Date(),
  ) {}

  async execute(token: string): Promise<Result<FichaDoProspectDto, AppError>> {
    if (!FORMATO_DO_TOKEN.test(token)) return ok({ situacao: "indisponivel" });
    const lida = await this.prospects.abrir(await hashDoToken(token));
    if (!lida.ok) return lida;
    const ficha = lida.value;
    const situacao = situacaoDoProspect(
      ficha && { ...ficha, estadoDaFicha: ficha.estado },
      this.agora(),
    );
    if (!ficha || situacao !== "aberta") {
      return ok({ situacao: situacao === "recebida" ? "recebida" : "indisponivel" });
    }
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
