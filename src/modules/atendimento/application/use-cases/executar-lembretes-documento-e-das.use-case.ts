import {
  entregarComReserva,
  executarRodada,
  falha,
  paraAndamento,
  SEM_ANDAMENTO,
  semDestinatario,
  type Andamento,
  type Vez,
} from "@/modules/atendimento/application/jobs/alertas-da-rodada";
import type { ComunicacaoSemContato } from "@/modules/atendimento/application/mensagens/comunicacao-proativa";
import type {
  EntregarComunicacaoPorCanaisPort,
  OcorrenciaDeEntrega,
} from "@/modules/atendimento/application/ports/in/entregar-comunicacao-por-canais.provider";
import type {
  ExecutarLembretesDocumentoEDasPort,
  LembretesExecutados,
} from "@/modules/atendimento/application/ports/in/executar-lembretes-documento-e-das.provider";
import type { ObterGuiaDasParaEnvioPort } from "@/modules/atendimento/application/ports/in/obter-guia-das-para-envio.provider";
import type { AlertaSetorPort } from "@/modules/atendimento/application/ports/out/alerta-setor.provider";
import type {
  ClienteParaLembrete,
  ClientesParaLembretePort,
} from "@/modules/atendimento/application/ports/out/clientes-para-lembrete.provider";
import {
  haDestinoValido,
  type DestinoDeEnvio,
  type DestinosDeEnvioPort,
} from "@/modules/atendimento/application/ports/out/destinos-de-envio.provider";
import type {
  RegistroDaRodadaPort,
  TarefaDaRodada,
} from "@/modules/atendimento/application/ports/out/registro-da-rodada.provider";
import type { RelogioPort } from "@/modules/atendimento/application/ports/out/relogio.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ServicoExternoError } from "@/shared/errors/servico-externo.error";
import { hojeIso, mesAtual } from "@/shared/kernel/mes-atual";
import { err, ok, type Result } from "@/shared/kernel/result";
import { SETOR_SN } from "@/shared/kernel/setores";
import type { TipoDeEnvio } from "@/shared/kernel/tipo-de-envio";

const DIA_DO_ENVIO_AVULSO = "2026-12-16";
const CLIENTES_DO_ENVIO_AVULSO = ["5cd11214", "7cd17544", "f0889759"];
// A função morre aos 300 s (`maxDuration` da rota): a folga cobre o Cliente em andamento.
const ORCAMENTO_DA_EXECUCAO_MS = 240_000;

type Reivindicadas = Record<TarefaDaRodada, boolean>;

const dasProntoPrimeiro = (a: ClienteParaLembrete, b: ClienteParaLembrete) =>
  Number(b.dasStatus === "pronto") - Number(a.dasStatus === "pronto");

export class ExecutarLembretesDocumentoEDas implements ExecutarLembretesDocumentoEDasPort {
  constructor(
    private readonly clientes: ClientesParaLembretePort,
    private readonly destinos: DestinosDeEnvioPort,
    private readonly guiaDas: ObterGuiaDasParaEnvioPort,
    private readonly entrega: EntregarComunicacaoPorCanaisPort,
    private readonly alertas: AlertaSetorPort,
    private readonly relogio: RelogioPort,
    private readonly registro: RegistroDaRodadaPort,
  ) {}

  async execute(): Promise<Result<LembretesExecutados, AppError>> {
    const agora = this.relogio.agora();
    const resumo: LembretesExecutados = {
      executado: hojeIso(agora) === DIA_DO_ENVIO_AVULSO,
      lembretes: 0,
      dasEnviados: 0,
      alertas: 0,
      falhas: 0,
      restantes: 0,
    };
    if (!resumo.executado) return ok(resumo);

    const clientes = await this.clientes.listar();
    if (!clientes.ok) return clientes;

    const dia = hojeIso(agora);
    const avaliados = await this.registro.atendidos(dia, "rodada");
    if (!avaliados.ok) return avaliados;
    const comDas = await this.registro.atendidos(dia, "das");
    if (!comDas.ok) return comDas;
    const faltam = (cliente: ClienteParaLembrete): Reivindicadas => ({
      rodada: false,
      das:
        CLIENTES_DO_ENVIO_AVULSO.some((id) => cliente.clienteId.startsWith(id)) &&
        cliente.dasStatus === "pronto" &&
        !comDas.value.has(cliente.clienteId),
    });
    const pendentes = clientes.value
      .filter((cliente) => faltam(cliente).rodada || faltam(cliente).das)
      .sort(dasProntoPrimeiro);

    const prazo = agora.getTime() + ORCAMENTO_DA_EXECUCAO_MS;
    const reivindicadas = new Map<string, Reivindicadas>();
    let vistos = 0;
    let naoRegistrados = 0;
    const reivindicar = async (clienteId: string, tarefa: TarefaDaRodada) => {
      const resultado = await this.registro.reivindicar(dia, clienteId, tarefa);
      if (!resultado.ok) naoRegistrados += 1;
      return resultado.ok && resultado.value;
    };
    const vezDe = async (cliente: ClienteParaLembrete): Promise<Vez> => {
      if (this.relogio.agora().getTime() >= prazo) return "parar";
      vistos += 1;
      const falta = faltam(cliente);
      const minhas = {
        das: falta.das && (await reivindicar(cliente.clienteId, "das")),
        rodada: falta.rodada && (await reivindicar(cliente.clienteId, "rodada")),
      };
      reivindicadas.set(cliente.clienteId, minhas);
      return minhas.rodada || minhas.das ? "atender" : "pular";
    };

    const rodada = await executarRodada(
      this.alertas,
      agora,
      pendentes,
      (cliente) => this.processar(cliente, agora, reivindicadas.get(cliente.clienteId)!),
      vezDe,
    );
    return ok({
      ...resumo,
      lembretes: rodada.andamentos.filter(([lembrete]) => lembrete.enviado).length,
      dasEnviados: rodada.andamentos.filter(([, das]) => das?.enviado).length,
      alertas: rodada.alertas,
      falhas: rodada.falhas + naoRegistrados,
      restantes: pendentes.length - vistos,
    });
  }

  private async processar(
    cliente: ClienteParaLembrete,
    agora: Date,
    minhas: Reivindicadas,
  ): Promise<Andamento[]> {
    const lembrete =
      minhas.rodada && cliente.documentoObrigatorio === "negativo"
        ? await this.lembrar(cliente, agora)
        : SEM_ANDAMENTO;
    const das = minhas.das
      ? await this.enviarDas(cliente, agora)
      : { enviado: false, ocorrencias: minhas.rodada ? this.dasPendente(cliente) : [] };
    // Atendimento pela metade não encerra os alertas que a outra metade abriu.
    const completo = minhas.rodada && (minhas.das || cliente.dasStatus !== "pronto");
    return [lembrete, completo ? das : { ...das, naoReavaliado: true }];
  }

  private dasPendente(cliente: ClienteParaLembrete): OcorrenciaDeEntrega[] {
    if (cliente.dasStatus !== "pendente" || cliente.documentoObrigatorio !== "positivo") return [];
    return [
      {
        tipo: "das_pendente",
        mensagem: `DAS de ${cliente.empresa} segue pendente com o documento obrigatório em dia.`,
      },
    ];
  }

  private async comDestinos(
    cliente: ClienteParaLembrete,
    tipo: TipoDeEnvio,
    seguir: (destinos: DestinoDeEnvio[]) => Promise<Andamento>,
  ): Promise<Andamento> {
    const resolvidos = await this.destinos.resolver(cliente.clienteId, SETOR_SN, tipo);
    if (!resolvidos.ok) return falha(`${cliente.empresa}: ${resolvidos.error.message}`);
    if (!haDestinoValido(resolvidos.value)) return semDestinatario(cliente.empresa, SETOR_SN, tipo);
    return seguir(resolvidos.value);
  }

  private lembrar(cliente: ClienteParaLembrete, agora: Date): Promise<Andamento> {
    const comunicacao: ComunicacaoSemContato = {
      tipo: "lembrete_documento_obrigatorio",
      setor: SETOR_SN,
      empresa: cliente.empresa,
    };
    return this.comDestinos(cliente, "lembrete_documento", (destinos) =>
      this.entregar(cliente, destinos, comunicacao, agora),
    );
  }

  private enviarDas(cliente: ClienteParaLembrete, agora: Date): Promise<Andamento> {
    return this.comDestinos(cliente, "das", (destinos) =>
      this.reservarEEntregarDas(cliente, destinos, agora),
    );
  }

  private reservarEEntregarDas(
    cliente: ClienteParaLembrete,
    destinos: DestinoDeEnvio[],
    agora: Date,
  ): Promise<Andamento> {
    const publicado: { caminho?: string } = {};
    return entregarComReserva({
      descricao: `DAS de ${cliente.empresa}`,
      reservar: () => this.clientes.reservarDas(cliente.clienteId),
      entregar: () => this.entregarGuia(cliente, destinos, agora, publicado),
      concluir: async (token) =>
        publicado.caminho
          ? this.clientes.concluirDas(cliente.clienteId, token, hojeIso(agora), publicado.caminho)
          : err(new ServicoExternoError("Caminho da guia do DAS entregue desconhecido.")),
      liberar: (token) => this.clientes.liberarDas(cliente.clienteId, token),
    });
  }

  private async entregarGuia(
    cliente: ClienteParaLembrete,
    destinos: DestinoDeEnvio[],
    agora: Date,
    publicado: { caminho?: string },
  ): Promise<Andamento> {
    const guia = await this.guiaDas.execute(cliente.clienteId, mesAtual(agora));
    if (!guia.ok) return falha(`DAS de ${cliente.empresa}: ${guia.error.message}`);
    const { caminho, ...conteudo } = guia.value;
    publicado.caminho = caminho;
    const comunicacao: ComunicacaoSemContato = {
      tipo: "envio_guia_das",
      setor: SETOR_SN,
      empresa: cliente.empresa,
      ...conteudo,
    };
    return this.entregar(cliente, destinos, comunicacao, agora);
  }

  private async entregar(
    cliente: ClienteParaLembrete,
    destinos: DestinoDeEnvio[],
    comunicacao: ComunicacaoSemContato,
    agora: Date,
  ): Promise<Andamento> {
    return paraAndamento(
      await this.entrega.execute({ cliente, destinos, comunicacao, agora }),
      cliente.empresa,
    );
  }
}
