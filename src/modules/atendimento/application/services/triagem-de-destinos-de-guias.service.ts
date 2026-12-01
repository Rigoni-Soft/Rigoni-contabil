import { semDestinatario } from "@/modules/atendimento/application/jobs/alertas-da-rodada";
import type { OcorrenciaDeEntrega } from "@/modules/atendimento/application/ports/in/entregar-comunicacao-por-canais.provider";
import type { ClienteParaParcelamento } from "@/modules/atendimento/application/ports/out/clientes-para-parcelamento.provider";
import {
  haDestinoValido,
  type DestinoDeEnvio,
  type DestinosDeEnvioPort,
} from "@/modules/atendimento/application/ports/out/destinos-de-envio.provider";
import type { ParcelamentoDoCliente } from "@/modules/atendimento/application/ports/out/parcelamentos-do-cliente.provider";
import type { SetoresProvider } from "@/modules/atendimento/application/ports/out/setores.provider";
import {
  leituraFalhou,
  ocorrenciasDeLeitura,
  registrar,
  type DestinosDoCliente,
  type FinanceiroDoEscritorio,
  type Triagem,
} from "@/modules/atendimento/application/services/tipos-da-entrega-de-guias";
import type { AppError } from "@/shared/errors/app.error";
import { ok, type Result } from "@/shared/kernel/result";
import { rotuloDoSetor, type SetorSlug } from "@/shared/kernel/setores";

export class TriagemDeDestinosDeGuias {
  constructor(
    private readonly destinos: DestinosDeEnvioPort,
    private readonly financeiro: FinanceiroDoEscritorio,
    private readonly setores: SetoresProvider,
  ) {}

  destinosDoCliente(clienteId: string): DestinosDoCliente {
    const lidos = new Map<SetorSlug, Promise<Result<DestinoDeEnvio[], AppError>>>();
    return (setor) => {
      const lido =
        lidos.get(setor) ?? this.destinos.resolver(clienteId, setor, "guia_parcelamento");
      lidos.set(setor, lido);
      return lido;
    };
  }

  async triar(
    destinos: DestinosDoCliente,
    parcelamentos: ParcelamentoDoCliente[],
  ): Promise<Triagem> {
    const listados = await this.setores.listar();
    const triagem: Triagem = {
      entregaveis: new Set(),
      falhas: new Map(),
      rotulos: listados.ok ? listados.value.rotulos : {},
    };
    for (const parcelamento of parcelamentos) {
      registrar(triagem, parcelamento, await this.temParaQuemEnviar(destinos, parcelamento));
    }
    return triagem;
  }

  private async temParaQuemEnviar(
    destinos: DestinosDoCliente,
    { interno, setor }: ParcelamentoDoCliente,
  ): Promise<Result<boolean, AppError>> {
    if (interno) return ok(Boolean(this.financeiro.telefone));
    const doSetor = await destinos(setor);
    if (!doSetor.ok) return doSetor;
    return ok(haDestinoValido(doSetor.value));
  }

  private ocorrenciasSemDestino(
    rotulos: Triagem["rotulos"],
    cliente: ClienteParaParcelamento,
    semDestino: ParcelamentoDoCliente[],
  ): OcorrenciaDeEntrega[] {
    return [...Map.groupBy(semDestino, (p) => p.setor)].flatMap(([setor, doSetor]) =>
      this.ocorrenciasDoSetor(cliente, setor, doSetor, rotuloDoSetor(rotulos, setor)),
    );
  }

  private ocorrenciasDoSetor(
    cliente: ClienteParaParcelamento,
    setor: SetorSlug,
    doSetor: ParcelamentoDoCliente[],
    nomeDoSetor: string,
  ): OcorrenciaDeEntrega[] {
    const internos = doSetor.filter((p) => p.interno);
    const semFinanceiro: OcorrenciaDeEntrega[] = [
      {
        tipo: "financeiro_ausente",
        setor,
        mensagem: `Parcelamento ${internos.map((p) => p.codigo).join(", ")} de ${cliente.empresa}: sem telefone do financeiro (FINANCEIRO_TELEFONE).`,
      },
    ];
    return [
      ...(internos.length > 0 ? semFinanceiro : []),
      ...(doSetor.some((p) => !p.interno)
        ? semDestinatario(cliente.empresa, setor, "guia_parcelamento", nomeDoSetor).ocorrencias
        : []),
    ];
  }

  ocorrenciasDeTriagem(
    cliente: ClienteParaParcelamento,
    descricao: string,
    emAberto: ParcelamentoDoCliente[],
    pendente: (p: ParcelamentoDoCliente) => boolean,
    { entregaveis, falhas, rotulos }: Triagem,
  ): OcorrenciaDeEntrega[] {
    const pendentes = emAberto.filter(pendente);
    const semDestino = pendentes.filter((p) => !entregaveis.has(p.id) && !leituraFalhou(p, falhas));
    return [
      ...ocorrenciasDeLeitura(descricao, falhas, pendentes),
      ...this.ocorrenciasSemDestino(rotulos, cliente, semDestino),
    ];
  }
}
