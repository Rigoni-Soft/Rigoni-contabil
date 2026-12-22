import { FichaBuilder } from "@/modules/fichas/domain/builders/ficha.builder";
import {
  atividadesDoPasso,
  atribuirAtividade,
  removerAtividade,
  type AtividadeDaFicha,
  type AtividadeDaTabela,
} from "@/modules/fichas/domain/services/atividades-da-ficha.service";
import { pendenciasParaEnviar } from "@/modules/fichas/domain/services/minimos-de-envio.service";
import { pendenciasParaConfirmar } from "@/modules/fichas/domain/services/requisitos-para-confirmar.service";
import {
  EstadoDaFicha,
  type EstadoDaFichaValor,
} from "@/modules/fichas/domain/value-objects/estado-da-ficha.vo";
import { PassoDaFicha } from "@/modules/fichas/domain/value-objects/passo-da-ficha.vo";
import type { TipoDeFicha } from "@/modules/fichas/domain/value-objects/tipo-de-ficha.vo";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { normalizarCnpj } from "@/shared/kernel/cnpj";
import {
  MENSAGEM_DO_MOTIVO,
  TAMANHO_MAXIMO_DO_MOTIVO,
  type DadosDosPassos,
} from "@/shared/kernel/minimos-da-ficha";
import { err, ok, type Result } from "@/shared/kernel/result";

export type FichaId = string;

export type AtorDaFicha = { id: string; papel: string; setor: string };

export type AcoesNaFicha = {
  editar: boolean;
  enviar: boolean;
  confirmar: boolean;
  devolver: boolean;
  delegar: boolean;
  revogarDelegacao: boolean;
  verificar: boolean;
  concluir: boolean;
  gerenciarLink: boolean;
  cancelar: boolean;
  pedirCancelamento: boolean;
  anuirCancelamento: boolean;
  negarCancelamento: boolean;
};

export type FichaProps = {
  id: FichaId;
  tipo: TipoDeFicha;
  estado: EstadoDaFicha;
  criadaPor: string;
  preenchidaPor: readonly string[];
  delegadoId: string | null;
  comOProspect: boolean;
  verificada: boolean;
  prospect: IdentificacaoDoProspect | null;
  clienteId: string | null;
  pontoSemVolta: boolean;
  pedidoDeCancelamento: PedidoDeCancelamento | null;
  passos: DadosDosPassos;
};

export type IdentificacaoDoProspect = { nome: string; contato: string };

export type PedidoDeCancelamento = {
  pedidoPor: string;
  justificativa: string;
  pedidoEm: string | null;
};

function textoEscrito(texto: string, mensagem: string): Result<string, ValidationError> {
  const escrito = texto.trim();
  if (escrito === "" || escrito.length > TAMANHO_MAXIMO_DO_MOTIVO) {
    return err(new ValidationError(mensagem));
  }
  return ok(escrito);
}

export const PASSOU_DO_PONTO_SEM_VOLTA =
  "O formulário passou do ponto sem volta e não se cancela mais.";
const MENSAGEM_DO_MOTIVO_DO_CANCELAMENTO = `Escreva o motivo do cancelamento (até ${TAMANHO_MAXIMO_DO_MOTIVO} caracteres).`;
const MENSAGEM_DA_JUSTIFICATIVA_DO_CANCELAMENTO = `Escreva a justificativa do pedido (até ${TAMANHO_MAXIMO_DO_MOTIVO} caracteres).`;
const MENSAGEM_DO_MOTIVO_DA_NEGATIVA = `Escreva o motivo de negar o pedido (até ${TAMANHO_MAXIMO_DO_MOTIVO} caracteres).`;

type Recusa = ForbiddenError | ConflictError;

const ANTES_DA_CONFIRMACAO: readonly EstadoDaFichaValor[] = [
  "rascunho",
  "devolvida",
  "em_complemento_do_adm",
  "enviada",
];
const NA_MESA_DO_ADMIN: readonly EstadoDaFichaValor[] = ["enviada", "aguardando_confirmacao"];

const PREENCHEU_NAO_CONFIRMA = "Quem preencheu ou completou o formulário não pode confirmá-lo.";
const foraDoEstado = () => err(new ConflictError("O estado do formulário não permite esta ação."));
const estaComOProspect = () =>
  err(new ConflictError("O formulário está com o prospect. Para preenchê-lo, revogue o link."));

export class Ficha {
  private constructor(private readonly props: Readonly<FichaProps>) {}

  static builder(): FichaBuilder {
    return new FichaBuilder((props) => new Ficha(props));
  }

  get id(): FichaId {
    return this.props.id;
  }

  get tipo(): TipoDeFicha {
    return this.props.tipo;
  }

  get estado(): EstadoDaFicha {
    return this.props.estado;
  }

  get criadaPor(): string {
    return this.props.criadaPor;
  }

  get delegadoId(): string | null {
    return this.props.delegadoId;
  }

  get comOProspect(): boolean {
    return this.props.comOProspect;
  }

  get verificada(): boolean {
    return this.props.verificada;
  }

  get prospect(): IdentificacaoDoProspect | null {
    return this.props.prospect;
  }

  get clienteId(): string | null {
    return this.props.clienteId;
  }

  get passos(): DadosDosPassos {
    return this.props.passos;
  }

  get pontoSemVolta(): boolean {
    return this.props.pontoSemVolta;
  }

  get pedidoDeCancelamento(): PedidoDeCancelamento | null {
    return this.props.pedidoDeCancelamento;
  }

  get atividades(): AtividadeDaFicha[] {
    return atividadesDoPasso(this.props.passos.atividade);
  }

  pendenciasParaEnviar(): string[] {
    return pendenciasParaEnviar(this.props.tipo.valor, this.props.passos);
  }

  pendenciasParaConfirmar(): string[] {
    return pendenciasParaConfirmar(this.props.tipo.valor, this.props.passos);
  }

  acoesPara(ator: AtorDaFicha): AcoesNaFicha {
    return {
      editar: this.autorizaEdicao(ator).ok,
      enviar: this.autorizaEnvio(ator).ok,
      confirmar: this.autorizaConfirmacao(ator).ok,
      devolver: this.autorizaDevolucao(ator).ok,
      delegar: this.autorizaDelegacao(ator).ok,
      revogarDelegacao: this.autorizaRevogacao(ator).ok,
      verificar: this.autorizaVerificacao(ator).ok,
      concluir: this.autorizaConclusao(ator).ok,
      gerenciarLink: this.autorizaLink(ator, "gerar").ok,
      cancelar: this.autorizaCancelamento(ator).ok,
      pedirCancelamento: this.autorizaPedidoDeCancelamento(ator).ok,
      anuirCancelamento: this.autorizaAnuencia(ator).ok,
      negarCancelamento: this.autorizaDecisaoDeCancelamento(ator).ok,
    };
  }

  atribuirAtividade(
    ator: AtorDaFicha,
    escolhida: AtividadeDaTabela,
    principal: boolean,
  ): Result<Ficha, Recusa> {
    return this.comAtividades(ator, atribuirAtividade(this.atividades, escolhida, principal));
  }

  removerAtividade(ator: AtorDaFicha, cnae: string): Result<Ficha, Recusa> {
    return this.comAtividades(ator, removerAtividade(this.atividades, cnae));
  }

  salvarPasso(
    ator: AtorDaFicha,
    passo: PassoDaFicha,
    dados: Record<string, unknown>,
  ): Result<Ficha, Recusa> {
    const autorizada = this.autorizaEdicao(ator);
    if (!autorizada.ok) return autorizada;
    return ok(this.com({ passos: { ...this.props.passos, [passo.valor]: dados } }));
  }

  enviar(ator: AtorDaFicha): Result<Ficha, Recusa | ValidationError> {
    const autorizada = this.autorizaEnvio(ator);
    if (!autorizada.ok) return autorizada;
    const pendencias = this.pendenciasParaEnviar();
    if (pendencias.length > 0) return err(new ValidationError(pendencias.join(" ")));
    return this.noEstado(
      ator.papel === "admin" ? "em_complemento_do_adm" : "aguardando_confirmacao",
    );
  }

  confirmar(ator: AtorDaFicha): Result<Ficha, Recusa | ValidationError> {
    const autorizada = this.autorizaConfirmacao(ator);
    if (!autorizada.ok) return autorizada;
    const pendencias = this.pendenciasParaConfirmar();
    if (pendencias.length > 0) return err(new ValidationError(pendencias.join(" ")));
    return this.noEstado("confirmada");
  }

  devolver(ator: AtorDaFicha, motivo: string): Result<Ficha, Recusa | ValidationError> {
    const autorizada = this.autorizaDevolucao(ator);
    if (!autorizada.ok) return autorizada;
    const escrito = textoEscrito(motivo, MENSAGEM_DO_MOTIVO);
    if (!escrito.ok) return escrito;
    return this.noEstado("devolvida", { delegadoId: null, verificada: false });
  }

  cancelar(ator: AtorDaFicha, motivo: string): Result<Ficha, Recusa | ValidationError> {
    const autorizada = this.autorizaCancelamento(ator);
    if (!autorizada.ok) return autorizada;
    const escrito = textoEscrito(motivo, MENSAGEM_DO_MOTIVO_DO_CANCELAMENTO);
    if (!escrito.ok) return escrito;
    return this.noEstado("cancelada", { delegadoId: null });
  }

  pedirCancelamento(
    ator: AtorDaFicha,
    justificativa: string,
  ): Result<Ficha, Recusa | ValidationError> {
    const autorizada = this.autorizaPedidoDeCancelamento(ator);
    if (!autorizada.ok) return autorizada;
    const escrita = textoEscrito(justificativa, MENSAGEM_DA_JUSTIFICATIVA_DO_CANCELAMENTO);
    if (!escrita.ok) return escrita;
    return ok(
      this.com({
        pedidoDeCancelamento: { pedidoPor: ator.id, justificativa: escrita.value, pedidoEm: null },
      }),
    );
  }

  anuirCancelamento(ator: AtorDaFicha): Result<Ficha, Recusa | ValidationError> {
    const autorizada = this.autorizaAnuencia(ator);
    if (!autorizada.ok) return autorizada;
    return this.noEstado("cancelada", { delegadoId: null, pedidoDeCancelamento: null });
  }

  negarCancelamento(ator: AtorDaFicha, motivo: string): Result<Ficha, Recusa | ValidationError> {
    const autorizada = this.autorizaDecisaoDeCancelamento(ator);
    if (!autorizada.ok) return autorizada;
    const escrito = textoEscrito(motivo, MENSAGEM_DO_MOTIVO_DA_NEGATIVA);
    if (!escrito.ok) return escrito;
    return ok(this.com({ pedidoDeCancelamento: null }));
  }

  aceitaProvidencias(): Result<void, Recusa> {
    if (this.props.estado.valor !== "confirmada") return foraDoEstado();
    return this.props.verificada
      ? ok(undefined)
      : err(new ConflictError("Verifique o formulário antes de marcar providências."));
  }

  verificar(ator: AtorDaFicha): Result<Ficha, Recusa> {
    const autorizada = this.autorizaVerificacao(ator);
    return autorizada.ok ? ok(this.com({ verificada: true })) : autorizada;
  }

  concluir(ator: AtorDaFicha): Result<Ficha, Recusa | ValidationError> {
    const autorizada = this.autorizaConclusao(ator);
    if (!autorizada.ok) return autorizada;
    const pendencias = this.pendenciasParaConfirmar();
    if (pendencias.length > 0) return err(new ValidationError(pendencias.join(" ")));
    return this.noEstado("concluida");
  }

  conferirCnpjDeConclusao(informado: string): Result<string, ValidationError> {
    const doFormulario = this.props.passos.empresa?.cnpj;
    const vemDoFormulario = ["transferencia", "alteracao", "baixa"].includes(this.props.tipo.valor);
    if (
      vemDoFormulario &&
      normalizarCnpj(typeof doFormulario === "string" ? doFormulario : "") !==
        normalizarCnpj(informado)
    ) {
      return err(
        new ValidationError("O CNPJ é o do formulário.", {
          cnpj: ["Use o CNPJ informado no formulário."],
        }),
      );
    }
    return ok(normalizarCnpj(informado));
  }

  delegar(ator: AtorDaFicha, lider: AtorDaFicha): Result<Ficha, Recusa | ValidationError> {
    const autorizada = this.autorizaDelegacao(ator);
    if (!autorizada.ok) return autorizada;
    const ehLiderQueConfirma =
      lider.papel === "lider_setor" && pode(lider, "confirmar_ficha", { delegadoDaFicha: true });
    if (!ehLiderQueConfirma) {
      return err(new ValidationError("Só se delega a um Líder do ADM ou do Societário."));
    }
    if (this.props.preenchidaPor.includes(lider.id)) {
      return err(new ValidationError(PREENCHEU_NAO_CONFIRMA));
    }
    return ok(this.com({ delegadoId: lider.id }));
  }

  revogarDelegacao(ator: AtorDaFicha): Result<Ficha, Recusa> {
    const autorizada = this.autorizaRevogacao(ator);
    return autorizada.ok ? ok(this.com({ delegadoId: null })) : autorizada;
  }

  autorizaLink(ator: AtorDaFicha, acao: "gerar" | "revogar"): Result<void, Recusa> {
    if (!pode(ator, "gerar_link_da_ficha")) {
      return err(new ForbiddenError("Só o Admin e o ADM cuidam do link do prospect."));
    }
    const temLink = this.acaoDePreencher() === "completar_ficha";
    const noEstado = acao === "revogar" || this.props.estado.emRascunho;
    return temLink && noEstado ? ok(undefined) : foraDoEstado();
  }

  private autorizaEdicao(ator: AtorDaFicha): Result<void, Recusa> {
    const livre = this.livreParaEscrita(ator);
    if (!livre.ok) return livre;
    const { valor } = this.props.estado;
    if (valor === "aguardando_confirmacao" && ator.papel === "admin") return ok(undefined);
    if (valor === "confirmada") return this.autorizaEdicaoDaConfirmada(ator);
    if (!pode(ator, this.acaoDePreencher())) {
      return err(new ForbiddenError("Você não preenche este formulário."));
    }
    return ANTES_DA_CONFIRMACAO.includes(valor)
      ? ok(undefined)
      : err(new ConflictError("O formulário já foi enviado e não aceita mais alteração."));
  }

  private autorizaEdicaoDaConfirmada(ator: AtorDaFicha): Result<void, Recusa> {
    if (!pode(ator, "concluir_ficha")) {
      return err(new ConflictError("O formulário confirmado só é alterado pelo Societário."));
    }
    return this.props.verificada
      ? ok(undefined)
      : err(new ConflictError("Verifique o formulário antes de alterá-lo."));
  }

  private autorizaEnvio(ator: AtorDaFicha): Result<void, Recusa> {
    if (!pode(ator, this.acaoDePreencher())) {
      return err(new ForbiddenError("Você não envia este formulário."));
    }
    const livre = this.livreParaEscrita(ator);
    if (!livre.ok) return livre;
    const { valor } = this.props.estado;
    const jaEstaComOAdm = ator.papel === "admin" && valor === "em_complemento_do_adm";
    return ANTES_DA_CONFIRMACAO.includes(valor) && !jaEstaComOAdm
      ? ok(undefined)
      : err(new ConflictError("O formulário já foi enviado."));
  }

  private autorizaConfirmacao(ator: AtorDaFicha): Result<void, Recusa> {
    const delegadoDaFicha = this.props.delegadoId === ator.id;
    if (!pode(ator, "confirmar_ficha", { delegadoDaFicha })) {
      return err(new ForbiddenError("Só o Admin ou quem recebeu a delegação confirma."));
    }
    if (this.props.comOProspect) return estaComOProspect();
    const ehAdmin = ator.papel === "admin";
    if (!ehAdmin && this.props.preenchidaPor.includes(ator.id)) {
      return err(new ForbiddenError(PREENCHEU_NAO_CONFIRMA));
    }
    const { valor } = this.props.estado;
    const preenchidaPeloProprioAdmin =
      valor === "rascunho" && ehAdmin && this.props.criadaPor === ator.id;
    return NA_MESA_DO_ADMIN.includes(valor) || preenchidaPeloProprioAdmin
      ? ok(undefined)
      : foraDoEstado();
  }

  private livreParaEscrita(ator: AtorDaFicha): Result<void, Recusa> {
    const decidindoPorDelegacao =
      this.props.delegadoId === ator.id && NA_MESA_DO_ADMIN.includes(this.props.estado.valor);
    if (decidindoPorDelegacao) {
      return err(new ForbiddenError("Quem recebeu a delegação só confirma ou devolve."));
    }
    return this.props.comOProspect ? estaComOProspect() : ok(undefined);
  }

  private autorizaDevolucao(ator: AtorDaFicha): Result<void, Recusa> {
    const { valor } = this.props.estado;
    const delegadoDaFicha = this.props.delegadoId === ator.id;
    const podeDevolver =
      valor === "confirmada"
        ? pode(ator, "concluir_ficha")
        : pode(ator, "confirmar_ficha", { delegadoDaFicha });
    if (!podeDevolver) return err(new ForbiddenError("Você não devolve este formulário."));
    return valor === "confirmada" || NA_MESA_DO_ADMIN.includes(valor)
      ? ok(undefined)
      : foraDoEstado();
  }

  private autorizaVerificacao(ator: AtorDaFicha): Result<void, Recusa> {
    if (!pode(ator, "concluir_ficha")) {
      return err(new ForbiddenError("Só o Societário verifica o formulário."));
    }
    return this.props.estado.valor === "confirmada" && !this.props.verificada
      ? ok(undefined)
      : foraDoEstado();
  }

  private autorizaCancelamento(ator: AtorDaFicha): Result<void, Recusa> {
    const delegadoDaFicha = this.props.delegadoId === ator.id;
    if (!pode(ator, "cancelar_ficha") && !pode(ator, "confirmar_ficha", { delegadoDaFicha })) {
      return err(new ForbiddenError("Só o Admin, o ADM e quem recebeu a delegação cancelam."));
    }
    const { valor } = this.props.estado;
    if (valor === "confirmada") {
      return err(new ConflictError("Depois da confirmação, peça o cancelamento ao Societário."));
    }
    return ANTES_DA_CONFIRMACAO.includes(valor) || valor === "aguardando_confirmacao"
      ? ok(undefined)
      : foraDoEstado();
  }

  private autorizaPedidoDeCancelamento(ator: AtorDaFicha): Result<void, Recusa> {
    if (!pode(ator, "pedir_cancelamento_da_ficha")) {
      return err(new ForbiddenError("Você não pede o cancelamento deste formulário."));
    }
    if (this.props.estado.valor !== "confirmada") return foraDoEstado();
    if (this.props.pedidoDeCancelamento) {
      return err(new ConflictError("Este formulário já tem um pedido de cancelamento."));
    }
    return this.props.pontoSemVolta
      ? err(new ConflictError(PASSOU_DO_PONTO_SEM_VOLTA))
      : ok(undefined);
  }

  private autorizaDecisaoDeCancelamento(ator: AtorDaFicha): Result<void, Recusa> {
    if (!pode(ator, "anuir_cancelamento_da_ficha")) {
      return err(new ForbiddenError("Só o Líder do Societário decide o cancelamento."));
    }
    if (this.props.estado.valor !== "confirmada") return foraDoEstado();
    return this.props.pedidoDeCancelamento
      ? ok(undefined)
      : err(new ConflictError("Este formulário não tem pedido de cancelamento."));
  }

  private autorizaAnuencia(ator: AtorDaFicha): Result<void, Recusa> {
    const autorizada = this.autorizaDecisaoDeCancelamento(ator);
    if (!autorizada.ok) return autorizada;
    return this.props.pontoSemVolta
      ? err(new ConflictError(PASSOU_DO_PONTO_SEM_VOLTA))
      : ok(undefined);
  }

  private autorizaConclusao(ator: AtorDaFicha): Result<void, Recusa> {
    if (!pode(ator, "concluir_ficha")) {
      return err(new ForbiddenError("Só o Societário conclui o formulário."));
    }
    if (this.props.pedidoDeCancelamento) {
      return err(new ConflictError("Decida o pedido de cancelamento antes de concluir."));
    }
    if (this.props.estado.valor === "confirmada" && !this.props.verificada) {
      return err(new ConflictError("Verifique o formulário antes de concluir."));
    }
    const conclui =
      this.props.estado.valor === "confirmada" &&
      ["abertura", "transferencia", "alteracao", "baixa"].includes(this.props.tipo.valor);
    return conclui ? ok(undefined) : foraDoEstado();
  }

  private autorizaDelegacao(ator: AtorDaFicha): Result<void, Recusa> {
    if (!pode(ator, "delegar_ficha")) {
      return err(new ForbiddenError("Só o Admin delega a confirmação."));
    }
    return NA_MESA_DO_ADMIN.includes(this.props.estado.valor) ? ok(undefined) : foraDoEstado();
  }

  private autorizaRevogacao(ator: AtorDaFicha): Result<void, Recusa> {
    const autorizada = this.autorizaDelegacao(ator);
    if (!autorizada.ok) return autorizada;
    return this.props.delegadoId
      ? ok(undefined)
      : err(new ConflictError("O formulário não tem delegação."));
  }

  private acaoDePreencher(): "completar_ficha" | "preencher_ficha" {
    const { valor } = this.props.tipo;
    return valor === "abertura" || valor === "transferencia"
      ? "completar_ficha"
      : "preencher_ficha";
  }

  private comAtividades(ator: AtorDaFicha, atividades: AtividadeDaFicha[]): Result<Ficha, Recusa> {
    const passo = PassoDaFicha.criar("atividade");
    if (!passo.ok) throw passo.error;
    return this.salvarPasso(ator, passo.value, { ...this.props.passos.atividade, atividades });
  }

  private noEstado(
    valor: EstadoDaFichaValor,
    alteracoes: Partial<FichaProps> = {},
  ): Result<Ficha, ValidationError> {
    const estado = EstadoDaFicha.criar(valor);
    return estado.ok ? ok(this.com({ ...alteracoes, estado: estado.value })) : estado;
  }

  private com(alteracoes: Partial<FichaProps>): Ficha {
    return new Ficha({ ...this.props, ...alteracoes });
  }
}
