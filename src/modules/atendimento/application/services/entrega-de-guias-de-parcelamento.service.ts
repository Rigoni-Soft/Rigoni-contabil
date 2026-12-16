import {
  falha,
  noSetor,
  paraAndamento,
  type Andamento,
} from "@/modules/atendimento/application/jobs/alertas-da-rodada";
import {
  identidadeDaGuia,
  type GuiaAtribuida,
} from "@/modules/atendimento/application/jobs/atribuir-guias-parcelamento";
import type { Guia } from "@/modules/atendimento/application/mensagens/comunicacao-proativa";
import type { EntregarComunicacaoPorCanaisPort } from "@/modules/atendimento/application/ports/in/entregar-comunicacao-por-canais.provider";
import type { CadastroFiscalCliente } from "@/modules/atendimento/application/ports/out/cliente-cnpj.provider";
import type { ClienteParaParcelamento } from "@/modules/atendimento/application/ports/out/clientes-para-parcelamento.provider";
import type { GuiaPublicadaPort } from "@/modules/atendimento/application/ports/out/guia-publicada.provider";
import type { ParcelamentosDoClientePort } from "@/modules/atendimento/application/ports/out/parcelamentos-do-cliente.provider";
import type { SetoresProvider } from "@/modules/atendimento/application/ports/out/setores.provider";
import {
  IDIOMA_DO_TEMPLATE,
  TEMPLATE_GUIA_INTERNA,
  type DestinosDoCliente,
  type EntregaDeGuia,
  type FinanceiroDoEscritorio,
  type GuiaAEntregar,
} from "@/modules/atendimento/application/services/tipos-da-entrega-de-guias";
import { chaveDoParcelamento } from "@/modules/atendimento/domain/services/guia-guardada.service";
import type { AppError } from "@/shared/errors/app.error";
import { comTentativas, ESPERA_MS, TENTATIVAS } from "@/shared/kernel/com-tentativas";
import { formatarParcela } from "@/shared/kernel/data-iso";
import { type Result } from "@/shared/kernel/result";
import { rotuloDoSetor, type SetorSlug } from "@/shared/kernel/setores";

export class EntregaDeGuiasDeParcelamento {
  constructor(
    private readonly parcelamentos: ParcelamentosDoClientePort,
    private readonly publicadas: GuiaPublicadaPort,
    private readonly entrega: EntregarComunicacaoPorCanaisPort,
    private readonly financeiro: FinanceiroDoEscritorio,
    private readonly setores: SetoresProvider,
    private readonly esperaEntreTentativasMs: number = ESPERA_MS,
  ) {}

  private async nomeDoSetor(setor: SetorSlug): Promise<string> {
    const listados = await this.setores.listar();
    return rotuloDoSetor(listados.ok ? listados.value.rotulos : {}, setor);
  }

  repetir<T>(operacao: () => Promise<Result<T, AppError>>) {
    return comTentativas(operacao, TENTATIVAS, this.esperaEntreTentativasMs);
  }

  async entregarGuias(
    cliente: ClienteParaParcelamento,
    destinos: DestinosDoCliente,
    agora: Date,
    atribuidas: GuiaAtribuida[],
    { travarAcordoNaFalha = false }: { travarAcordoNaFalha?: boolean } = {},
  ): Promise<Andamento[]> {
    let cadastro: Promise<Result<CadastroFiscalCliente, AppError>> | undefined;
    const cnpjDoCliente = () =>
      (cadastro ??= this.financeiro.cnpjs.cadastroFiscalDoCliente(cliente.clienteId));
    const andamento = {
      descontadas: new Map<string, number>(),
      travados: new Set<string>(),
      travarAcordoNaFalha,
    };
    const andamentos: Andamento[] = [];
    for (const atribuida of atribuidas) {
      andamentos.push(
        ...(await this.passoDaGuia(cliente, destinos, agora, atribuida, andamento, cnpjDoCliente)),
      );
    }
    return andamentos;
  }

  private async passoDaGuia(
    cliente: ClienteParaParcelamento,
    destinos: DestinosDoCliente,
    agora: Date,
    atribuida: GuiaAtribuida,
    estado: {
      descontadas: Map<string, number>;
      travados: Set<string>;
      travarAcordoNaFalha: boolean;
    },
    cnpjDoCliente: () => Promise<Result<CadastroFiscalCliente, AppError>>,
  ): Promise<Andamento[]> {
    const { id, parcelasRestantes } = atribuida.parcelamento;
    if (estado.travados.has(id)) return [];
    const restantesDepois = parcelasRestantes - (estado.descontadas.get(id) ?? 0) - 1;
    if (restantesDepois < 0) return [this.guiaDeSobra(cliente, atribuida)];
    const entrega = await this.entregarGuia(
      cliente,
      destinos,
      agora,
      { ...atribuida, restantesDepois },
      cnpjDoCliente,
    );
    if (estado.travarAcordoNaFalha && !entrega.completa) estado.travados.add(id);
    if (entrega.descontou) estado.descontadas.set(id, (estado.descontadas.get(id) ?? 0) + 1);
    return [noSetor(entrega.andamento, atribuida.parcelamento.setor)];
  }

  private guiaDeSobra(cliente: ClienteParaParcelamento, atribuida: GuiaAtribuida): Andamento {
    const { codigo, setor } = atribuida.parcelamento;
    return noSetor(
      falha(
        `Parcelamento ${codigo} de ${cliente.empresa}: guia ${formatarParcela(atribuida.parcela)} de sobra, o parcelamento já quitou; nada foi enviado. Conferir com o provedor.`,
      ),
      setor,
    );
  }

  private async entregarGuia(
    cliente: ClienteParaParcelamento,
    destinos: DestinosDoCliente,
    agora: Date,
    atribuida: GuiaAEntregar,
    cnpjDoCliente: () => Promise<Result<CadastroFiscalCliente, AppError>>,
  ): Promise<EntregaDeGuia> {
    const { parcelamento, guia, parcela } = atribuida;
    const descricao = `Parcelamento ${parcelamento.codigo} de ${cliente.empresa}`;
    const publicada = await this.repetir(() =>
      this.publicadas.publicar(
        cliente.clienteId,
        guia,
        chaveDoParcelamento(parcelamento.id, parcela),
      ),
    );
    if (!publicada.ok) {
      return {
        andamento: falha(`${descricao}: ${publicada.error.message}`),
        descontou: false,
        completa: false,
      };
    }

    const documento: Guia = { url: publicada.value.url, nomeArquivo: guia.nomeArquivo };
    const andamento = parcelamento.interno
      ? await this.entregarAoFinanceiro(cliente, atribuida, documento, cnpjDoCliente, descricao)
      : await this.entregarAosDestinos(cliente, destinos, agora, atribuida, documento, descricao);
    if (!andamento.enviado) return { andamento, descontou: false, completa: false };

    const registro = await this.parcelamentos.registrarEnvio(
      parcelamento.id,
      parcela,
      identidadeDaGuia(guia),
      publicada.value.caminho,
    );
    if (registro.ok && registro.value !== "nao_elegivel") {
      return { andamento, descontou: registro.value === "registrado", completa: true };
    }
    const aviso = registro.ok
      ? `${descricao}: entregue, mas o parcelamento deixou de estar em aberto e o envio não foi registrado.`
      : `${descricao}: entregue, mas o envio não foi registrado (${registro.error.message}).`;
    return {
      andamento: {
        enviado: true,
        ocorrencias: [...andamento.ocorrencias, ...falha(aviso).ocorrencias],
      },
      descontou: false,
      completa: false,
    };
  }

  private async entregarAosDestinos(
    cliente: ClienteParaParcelamento,
    destinos: DestinosDoCliente,
    agora: Date,
    { parcelamento, parcela }: GuiaAEntregar,
    documento: Guia,
    descricao: string,
  ): Promise<Andamento> {
    const doSetor = await destinos(parcelamento.setor);
    if (!doSetor.ok) return falha(`${descricao}: ${doSetor.error.message}`);
    return paraAndamento(
      await this.entrega.execute({
        cliente,
        destinos: doSetor.value,
        comunicacao: {
          tipo: "envio_guia_parcelamento",
          setor: await this.nomeDoSetor(parcelamento.setor),
          empresa: cliente.empresa,
          parcela: formatarParcela(parcela),
          guia: documento,
        },
        agora,
      }),
      descricao,
    );
  }

  private async entregarAoFinanceiro(
    cliente: ClienteParaParcelamento,
    { parcelamento, parcela, restantesDepois }: GuiaAEntregar,
    documento: Guia,
    cnpjDoCliente: () => Promise<Result<CadastroFiscalCliente, AppError>>,
    descricao: string,
  ): Promise<Andamento> {
    const { telefone, envio } = this.financeiro;
    if (!telefone) return falha(`${descricao}: sem telefone do financeiro.`);
    const cadastro = await cnpjDoCliente();
    if (!cadastro.ok) return falha(`${descricao}: ${cadastro.error.message}`);

    const template = {
      telefone,
      nome: TEMPLATE_GUIA_INTERNA,
      idioma: IDIOMA_DO_TEMPLATE,
      variaveis: [
        cliente.empresa,
        cadastro.value.cnpj,
        parcelamento.codigo,
        formatarParcela(parcela),
        String(restantesDepois),
        await this.nomeDoSetor(parcelamento.setor),
      ],
      documento,
    };
    const enviada = await this.repetir(() => envio.enviarTemplate(template));
    if (!enviada.ok) return falha(`${descricao}: ${enviada.error.message}`);
    return { enviado: true, ocorrencias: [] };
  }
}
