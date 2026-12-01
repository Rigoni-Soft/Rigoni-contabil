import {
  entregarComReserva,
  executarRodada,
  falha,
  paraAndamento,
  SEM_ANDAMENTO,
  semDestinatario,
  type Andamento,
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
import type { RelogioPort } from "@/modules/atendimento/application/ports/out/relogio.provider";
import type { SetoresProvider } from "@/modules/atendimento/application/ports/out/setores.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ServicoExternoError } from "@/shared/errors/servico-externo.error";
import { diaDoMes, hojeIso, mesAtual } from "@/shared/kernel/mes-atual";
import { err, ok, type Result } from "@/shared/kernel/result";
import { rotuloDoSetor, SETOR_SN } from "@/shared/kernel/setores";
import type { TipoDeEnvio } from "@/shared/kernel/tipo-de-envio";

const DIAS_DO_JOB = [1, 5, 10, 15];

export class ExecutarLembretesDocumentoEDas implements ExecutarLembretesDocumentoEDasPort {
  constructor(
    private readonly clientes: ClientesParaLembretePort,
    private readonly destinos: DestinosDeEnvioPort,
    private readonly guiaDas: ObterGuiaDasParaEnvioPort,
    private readonly entrega: EntregarComunicacaoPorCanaisPort,
    private readonly alertas: AlertaSetorPort,
    private readonly relogio: RelogioPort,
    private readonly setores: SetoresProvider,
  ) {}

  async execute(): Promise<Result<LembretesExecutados, AppError>> {
    const agora = this.relogio.agora();
    const resumo: LembretesExecutados = {
      executado: DIAS_DO_JOB.includes(diaDoMes(agora)),
      lembretes: 0,
      dasEnviados: 0,
      alertas: 0,
      falhas: 0,
    };
    if (!resumo.executado) return ok(resumo);

    const clientes = await this.clientes.listar();
    if (!clientes.ok) return clientes;

    const listados = await this.setores.listar();
    const nomeSn = rotuloDoSetor(listados.ok ? listados.value.rotulos : {}, SETOR_SN);

    const rodada = await executarRodada(this.alertas, agora, clientes.value, (cliente) =>
      this.processar(cliente, agora, nomeSn),
    );
    return ok({
      ...resumo,
      lembretes: rodada.andamentos.filter(([lembrete]) => lembrete.enviado).length,
      dasEnviados: rodada.andamentos.filter(([, das]) => das?.enviado).length,
      alertas: rodada.alertas,
      falhas: rodada.falhas,
    });
  }

  private async processar(
    cliente: ClienteParaLembrete,
    agora: Date,
    nomeSn: string,
  ): Promise<Andamento[]> {
    const lembrete =
      cliente.documentoObrigatorio === "negativo"
        ? await this.lembrar(cliente, agora, nomeSn)
        : SEM_ANDAMENTO;
    const das =
      cliente.dasStatus === "pronto"
        ? await this.enviarDas(cliente, agora, nomeSn)
        : { enviado: false, ocorrencias: this.dasPendente(cliente) };
    return [lembrete, das];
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
    nomeSn: string,
    seguir: (destinos: DestinoDeEnvio[]) => Promise<Andamento>,
  ): Promise<Andamento> {
    const resolvidos = await this.destinos.resolver(cliente.clienteId, SETOR_SN, tipo);
    if (!resolvidos.ok) return falha(`${cliente.empresa}: ${resolvidos.error.message}`);
    if (!haDestinoValido(resolvidos.value)) {
      return semDestinatario(cliente.empresa, SETOR_SN, tipo, nomeSn);
    }
    return seguir(resolvidos.value);
  }

  private lembrar(cliente: ClienteParaLembrete, agora: Date, nomeSn: string): Promise<Andamento> {
    const comunicacao: ComunicacaoSemContato = {
      tipo: "lembrete_documento_obrigatorio",
      empresa: cliente.empresa,
    };
    return this.comDestinos(cliente, "lembrete_documento", nomeSn, (destinos) =>
      this.entregar(cliente, destinos, comunicacao, agora),
    );
  }

  private enviarDas(cliente: ClienteParaLembrete, agora: Date, nomeSn: string): Promise<Andamento> {
    return this.comDestinos(cliente, "das", nomeSn, (destinos) =>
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
