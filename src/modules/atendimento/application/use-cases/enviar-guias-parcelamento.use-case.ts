import {
  falha,
  noSetor,
  SEM_ANDAMENTO,
  type Andamento,
} from "@/modules/atendimento/application/jobs/alertas-da-rodada";
import {
  atribuirGuiasParcelamento,
  type GuiaAtribuida,
} from "@/modules/atendimento/application/jobs/atribuir-guias-parcelamento";
import {
  guiaPgfn,
  guiasPgfnAEntregar,
  reservarELerGuiaPgfn,
} from "@/modules/atendimento/application/jobs/guias-pgfn-a-entregar";
import type { EntregarComunicacaoPorCanaisPort } from "@/modules/atendimento/application/ports/in/entregar-comunicacao-por-canais.provider";
import type {
  EnviarGuiasParcelamentoInput,
  EnviarGuiasParcelamentoPort,
} from "@/modules/atendimento/application/ports/in/enviar-guias-parcelamento.provider";
import { type DestinosDeEnvioPort } from "@/modules/atendimento/application/ports/out/destinos-de-envio.provider";
import type { GuiaPublicadaPort } from "@/modules/atendimento/application/ports/out/guia-publicada.provider";
import type { GuiasParcelamentoPort } from "@/modules/atendimento/application/ports/out/guias-parcelamento.provider";
import type { GuiasPgfnPort } from "@/modules/atendimento/application/ports/out/guias-pgfn.provider";
import type {
  ParcelamentoDoCliente,
  ParcelamentosDoClientePort,
} from "@/modules/atendimento/application/ports/out/parcelamentos-do-cliente.provider";
import type { SetoresProvider } from "@/modules/atendimento/application/ports/out/setores.provider";
import { EntregaDeGuiasDeParcelamento } from "@/modules/atendimento/application/services/entrega-de-guias-de-parcelamento.service";
import type {
  DestinosDoCliente,
  FinanceiroDoEscritorio,
} from "@/modules/atendimento/application/services/tipos-da-entrega-de-guias";
import { TriagemDeDestinosDeGuias } from "@/modules/atendimento/application/services/triagem-de-destinos-de-guias.service";
import { ESPERA_MS } from "@/shared/kernel/com-tentativas";
import { mesAtual } from "@/shared/kernel/mes-atual";

export class EnviarGuiasParcelamento implements EnviarGuiasParcelamentoPort {
  private readonly triagem: TriagemDeDestinosDeGuias;
  private readonly entregaDeGuias: EntregaDeGuiasDeParcelamento;

  constructor(
    private readonly parcelamentos: ParcelamentosDoClientePort,
    destinos: DestinosDeEnvioPort,
    private readonly guias: GuiasParcelamentoPort,
    publicadas: GuiaPublicadaPort,
    entrega: EntregarComunicacaoPorCanaisPort,
    financeiro: FinanceiroDoEscritorio,
    private readonly pgfn: GuiasPgfnPort,
    setores: SetoresProvider,
    esperaEntreTentativasMs: number = ESPERA_MS,
  ) {
    this.triagem = new TriagemDeDestinosDeGuias(destinos, financeiro, setores);
    this.entregaDeGuias = new EntregaDeGuiasDeParcelamento(
      parcelamentos,
      publicadas,
      entrega,
      financeiro,
      setores,
      esperaEntreTentativasMs,
    );
  }

  async execute(entrada: EnviarGuiasParcelamentoInput): Promise<Andamento> {
    const destinos = this.triagem.destinosDoCliente(entrada.cliente.clienteId);
    const receita = await this.enviarReceita(entrada, destinos);
    const pgfn = await this.enviarPgfn(entrada, destinos);
    return {
      enviado: receita.enviado || pgfn.enviado,
      ocorrencias: [...receita.ocorrencias, ...pgfn.ocorrencias],
    };
  }

  private async reservarGuia(
    cliente: EnviarGuiasParcelamentoInput["cliente"],
    { parcelamento, competencia, caminho }: ReturnType<typeof guiasPgfnAEntregar>[number],
    entregaveis: Set<string>,
    travados: Set<string>,
  ): Promise<{
    reservas: { id: string; competencia: string; token: string }[];
    atribuidas: GuiaAtribuida[];
    andamentos: Andamento[];
  }> {
    const nada = { reservas: [], atribuidas: [], andamentos: [] };
    if (!entregaveis.has(parcelamento.id) || travados.has(parcelamento.id)) return nada;
    const pdf = await this.entregaDeGuias.repetir(() =>
      reservarELerGuiaPgfn(this.pgfn, cliente.clienteId, parcelamento.id, {
        competencia,
        caminho,
      }),
    );
    if (!pdf.ok) {
      travados.add(parcelamento.id);
      const motivo = `Parcelamento ${parcelamento.codigo} de ${cliente.empresa}: ${pdf.error.message}`;
      return { ...nada, andamentos: [noSetor(falha(motivo), parcelamento.setor)] };
    }
    return {
      reservas: [{ id: parcelamento.id, competencia, token: pdf.value.token }],
      atribuidas: [
        {
          parcelamento,
          parcela: competencia,
          guia: guiaPgfn(parcelamento.codigo, competencia, pdf.value.pdf),
        },
      ],
      andamentos: [],
    };
  }

  private async enviarPgfn(
    { cliente, agora }: EnviarGuiasParcelamentoInput,
    destinos: DestinosDoCliente,
  ): Promise<Andamento> {
    const descricao = `Parcelamento PGFN de ${cliente.empresa}`;
    const emAberto = await this.pgfn.listarEmAberto(cliente.clienteId);
    if (!emAberto.ok) return falha(`${descricao}: ${emAberto.error.message}`);

    const mes = mesAtual(agora).replace("-", "");
    const pendentes = guiasPgfnAEntregar(emAberto.value, mes);
    if (pendentes.length === 0) return SEM_ANDAMENTO;
    const triagem = await this.triagem.triar(destinos, emAberto.value);
    const { entregaveis } = triagem;
    const travados = new Set<string>();
    const andamentos: Andamento[] = [];
    const atribuidas: GuiaAtribuida[] = [];
    const reservas: { id: string; competencia: string; token: string }[] = [];
    for (const pendente of pendentes) {
      const reserva = await this.reservarGuia(cliente, pendente, entregaveis, travados);
      reservas.push(...reserva.reservas);
      atribuidas.push(...reserva.atribuidas);
      andamentos.push(...reserva.andamentos);
    }
    try {
      andamentos.push(
        ...(await this.entregaDeGuias.entregarGuias(cliente, destinos, agora, atribuidas, {
          travarAcordoNaFalha: true,
        })),
      );
    } finally {
      await Promise.all(reservas.map((r) => this.pgfn.liberar(r.id, r.competencia, r.token)));
    }
    return {
      enviado: andamentos.some((a) => a.enviado),
      ocorrencias: [
        ...this.triagem.ocorrenciasDeTriagem(
          cliente,
          descricao,
          emAberto.value,
          (p) => pendentes.some((g) => g.parcelamento.id === p.id),
          triagem,
        ),
        ...andamentos.flatMap((a) => a.ocorrencias),
      ],
    };
  }

  private async enviarReceita(
    { cliente, agora }: EnviarGuiasParcelamentoInput,
    destinos: DestinosDoCliente,
  ): Promise<Andamento> {
    const descricao = `Parcelamento de ${cliente.empresa}`;
    const emAberto = await this.parcelamentos.listarEmAberto(cliente.clienteId);
    if (!emAberto.ok) return falha(`${descricao}: ${emAberto.error.message}`);

    const mes = mesAtual(agora).replace("-", "");
    const pendente = (p: ParcelamentoDoCliente) => !p.parcelasEnviadas.includes(mes);
    if (!emAberto.value.some(pendente)) return SEM_ANDAMENTO;
    const triagem = await this.triagem.triar(destinos, emAberto.value);
    const alvos = emAberto.value.filter((p) => triagem.entregaveis.has(p.id));
    const idsDosAlvos = new Set(alvos.map((p) => p.id));
    const aEntregar = alvos.filter(pendente);
    const ocorrencias = this.triagem.ocorrenciasDeTriagem(
      cliente,
      descricao,
      emAberto.value,
      pendente,
      triagem,
    );
    if (aEntregar.length === 0) return { enviado: false, ocorrencias };

    const parcelasQueTodosRecebem = alvos[0].parcelasEnviadas.filter((parcela) =>
      alvos.every((p) => p.parcelasEnviadas.includes(parcela)),
    );
    const buscadas = await this.entregaDeGuias.repetir(() =>
      this.guias.buscarGuiasParcelamento(cliente.clienteId, parcelasQueTodosRecebem),
    );
    if (!buscadas.ok) return falha(`${descricao}: ${buscadas.error.message}`);

    const entregues = await this.parcelamentos.guiasEntregues(cliente.clienteId);
    if (!entregues.ok) return falha(`${descricao}: ${entregues.error.message}`);

    const atribuidas = atribuirGuiasParcelamento(buscadas.value, emAberto.value, entregues.value);
    const andamentos = await this.entregaDeGuias.entregarGuias(
      cliente,
      destinos,
      agora,
      atribuidas.filter((a) => idsDosAlvos.has(a.parcelamento.id)),
    );

    const comGuia = new Set(
      atribuidas.filter((a) => a.parcela === mes).map((a) => a.parcelamento.id),
    );
    const semGuia = aEntregar.filter((p) => !comGuia.has(p.id));
    ocorrencias.push(...andamentos.flatMap((a) => a.ocorrencias));
    for (const [setor, doSetor] of Map.groupBy(semGuia, (p) => p.setor)) {
      ocorrencias.push({
        tipo: "parcelamento_sem_guia",
        setor,
        mensagem: `${descricao}: sem guia para o parcelamento ${doSetor.map((p) => p.codigo).join(", ")}.`,
      });
    }
    return { enviado: andamentos.some((a) => a.enviado), ocorrencias };
  }
}
