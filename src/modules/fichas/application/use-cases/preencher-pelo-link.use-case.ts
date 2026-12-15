import type {
  PreencherPeloLinkInput,
  PreencherPeloLinkPort,
} from "@/modules/fichas/application/ports/in/preencher-pelo-link.provider";
import type { AtividadeRepository } from "@/modules/fichas/application/ports/out/atividade.repository";
import type { NotificadorPort } from "@/modules/fichas/application/ports/out/notificador.provider";
import type { ProspectRepository } from "@/modules/fichas/application/ports/out/prospect.repository";
import {
  abrirParaEscrever,
  type FichaAberta,
} from "@/modules/fichas/application/services/escrita-pelo-link.service";
import {
  camposProibidos,
  ESCRITAS_POR_MINUTO,
  sanear,
  VERSAO_DO_CONSENTIMENTO,
} from "@/modules/fichas/domain/services/acesso-do-prospect.service";
import {
  atividadesDoPasso,
  atribuirAtividade,
  removerAtividade,
} from "@/modules/fichas/domain/services/atividades-da-ficha.service";
import { TipoDeFicha } from "@/modules/fichas/domain/value-objects/tipo-de-ficha.vo";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok, type Result } from "@/shared/kernel/result";

type Entrada<A extends PreencherPeloLinkInput["acao"]> = Extract<
  PreencherPeloLinkInput,
  { acao: A }
>;

export class PreencherPeloLink implements PreencherPeloLinkPort {
  constructor(
    private readonly prospects: ProspectRepository,
    private readonly atividades: AtividadeRepository,
    private readonly notificador: NotificadorPort,
    private readonly agora: () => Date = () => new Date(),
  ) {}

  async execute(input: PreencherPeloLinkInput): Promise<Result<void, AppError>> {
    const aberta = await abrirParaEscrever(
      this.prospects,
      input.token,
      { tipo: "escrita", maximo: ESCRITAS_POR_MINUTO },
      this.agora(),
    );
    if (!aberta.ok) return aberta;
    if (input.acao === "aceitar") return this.aceitar(aberta.value, input);
    if (!aberta.value.ficha.aceitou) {
      return err(new ForbiddenError("Leia o aviso e dê o consentimento antes de preencher."));
    }
    return this.preencher(aberta.value, input);
  }

  private preencher(
    aberta: FichaAberta,
    input: Exclude<PreencherPeloLinkInput, { acao: "aceitar" }>,
  ): Promise<Result<void, AppError>> {
    if (input.acao === "identificar") return this.identificar(aberta, input);
    if (input.acao === "salvar_passo") return this.salvarPasso(aberta, input);
    if (input.acao === "enviar") return this.enviar(aberta);
    return this.alterarAtividades(aberta, input);
  }

  private async aceitar(
    { hash }: FichaAberta,
    input: Entrada<"aceitar">,
  ): Promise<Result<void, AppError>> {
    if (!input.declaraAutorizacao) {
      return err(new ValidationError("Declare que tem autorização dos sócios."));
    }
    return this.prospects.aceitar(hash, VERSAO_DO_CONSENTIMENTO);
  }

  private async identificar(
    { hash }: FichaAberta,
    input: Entrada<"identificar">,
  ): Promise<Result<void, AppError>> {
    const nome = String(sanear(input.nome));
    const contato = String(sanear(input.contato));
    if (nome === "" || contato === "") {
      return err(new ValidationError("Informe o seu nome e um contato."));
    }
    return this.prospects.identificar(hash, nome, contato);
  }

  private async salvarPasso(
    { hash, ficha }: FichaAberta,
    input: Entrada<"salvar_passo">,
  ): Promise<Result<void, AppError>> {
    const tipo = TipoDeFicha.criar(ficha.tipo);
    if (!tipo.ok) return tipo;
    const proibidos = camposProibidos(tipo.value.valor, input.passo, input.dados);
    if (proibidos.length > 0) {
      return err(new ForbiddenError(`Campo que não se preenche aqui: ${proibidos.join(", ")}.`));
    }
    return this.prospects.salvarPasso(
      hash,
      input.passo,
      sanear(input.dados) as Record<string, unknown>,
    );
  }

  private async alterarAtividades(
    { hash, ficha }: FichaAberta,
    input: Entrada<"atribuir_atividade"> | Entrada<"remover_atividade">,
  ): Promise<Result<void, AppError>> {
    const atuais = atividadesDoPasso(ficha.passos.atividade);
    const lidas = Array.isArray(ficha.passos.atividade?.atividades)
      ? ficha.passos.atividade.atividades
      : [];
    const cnae = input.cnae.replace(/\D/g, "");
    if (input.acao === "remover_atividade") {
      return this.prospects.salvarPasso(
        hash,
        "atividade",
        { atividades: removerAtividade(atuais, cnae) },
        lidas,
      );
    }
    const escolhida = await this.atividades.buscarPorCnae(cnae);
    if (!escolhida.ok) return escolhida;
    if (!escolhida.value) return err(new NotFoundError("Atividade não encontrada."));
    return this.prospects.salvarPasso(
      hash,
      "atividade",
      { atividades: atribuirAtividade(atuais, escolhida.value, input.principal) },
      lidas,
    );
  }

  private async enviar({ hash, ficha }: FichaAberta): Promise<Result<void, AppError>> {
    const enviada = await this.prospects.enviar(hash);
    if (!enviada.ok) return enviada;
    const notificada = await this.notificador.notificar({
      tipo: "ficha_enviada",
      fichaId: ficha.fichaId,
    });
    if (!notificada.ok) {
      console.error("Falha ao notificar o envio da Ficha", ficha.fichaId, notificada.error);
    }
    return ok(undefined);
  }
}
