import type {
  EventoDaLinhaDoTempoDto,
  FichaDto,
} from "@/modules/fichas/application/dtos/ficha.dto";
import type { ObterFichaPort } from "@/modules/fichas/application/ports/in/obter-ficha.provider";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import type { PedidoDeCancelamento } from "@/modules/fichas/domain/entities/ficha.entity";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { err, ok, type Result } from "@/shared/kernel/result";

function delegadoDaFicha(
  delegadoId: string | null,
  eventos: EventoDaLinhaDoTempoDto[],
): FichaDto["delegado"] {
  if (!delegadoId) return null;
  const delegacao = eventos.findLast((evento) => evento.evento === "delegada");
  return { id: delegadoId, nome: delegacao?.envolvidoNome ?? "" };
}

function pedidoDaFicha(
  pedido: PedidoDeCancelamento | null,
  eventos: EventoDaLinhaDoTempoDto[],
): FichaDto["pedidoDeCancelamento"] {
  if (!pedido) return null;
  const pedidoNaLinha = eventos.findLast((evento) => evento.evento === "cancelamento_pedido");
  return {
    pedidoPorNome: pedidoNaLinha?.atorNome ?? "",
    justificativa: pedido.justificativa,
    pedidoEm: pedido.pedidoEm,
  };
}

export class ObterFicha implements ObterFichaPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly fichas: FichaRepository,
  ) {}

  async execute(fichaId: string): Promise<Result<FichaDto, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "ver_ficha")) {
      return err(new ForbiddenError("Você não vê Formulários."));
    }

    const [lida, linhaDoTempo] = await Promise.all([
      this.fichas.buscarPorId(fichaId),
      this.fichas.linhaDoTempo(fichaId),
    ]);
    if (!lida.ok) return lida;
    if (!lida.value) return err(new NotFoundError("Formulário não encontrado."));
    if (!linhaDoTempo.ok) return linhaDoTempo;

    const ficha = lida.value;
    return ok({
      id: ficha.id,
      tipo: ficha.tipo.valor,
      estado: ficha.estado.valor,
      passos: { ...ficha.passos },
      pendenciasParaEnviar: ficha.pendenciasParaEnviar(),
      delegado: delegadoDaFicha(ficha.delegadoId, linhaDoTempo.value),
      acoes: ficha.acoesPara(ator),
      verificada: ficha.verificada,
      comOProspect: ficha.comOProspect,
      prospect: ficha.prospect,
      clienteId: ficha.clienteId,
      pontoSemVolta: ficha.pontoSemVolta,
      pedidoDeCancelamento: pedidoDaFicha(ficha.pedidoDeCancelamento, linhaDoTempo.value),
      linhaDoTempo: linhaDoTempo.value,
    });
  }
}
