import {
  ALTERACOES_POR_PAGINA,
  COMANDO_MAIS,
  impressaoDaLista,
  LISTA_MUDOU,
  listaDaPagina,
  MODOS,
  PERGUNTA_TIPO,
  SEM_ALTERACOES,
  SEM_CONTRATO,
  type Modo,
} from "@/modules/atendimento/application/mensagens/textos-da-ura";
import type {
  DocumentoContratual,
  DocumentosContratuaisPort,
} from "@/modules/atendimento/application/ports/out/documentos-contratuais.provider";
import type { ContatoIdentificado } from "@/modules/atendimento/application/ports/out/identificacao-contato.provider";
import type {
  SessaoAtendimento,
  SessaoAtendimentoPort,
} from "@/modules/atendimento/application/ports/out/sessao-atendimento.provider";
import type {
  CanalDaUra,
  Conversa,
  Documentos,
} from "@/modules/atendimento/application/services/canal-da-ura.service";
import { descreverDocumento } from "@/modules/atendimento/domain/services/documento-contratual.service";
import { paginar } from "@/modules/atendimento/domain/services/paginacao.service";
import type { AppError } from "@/shared/errors/app.error";
import { ok, type Result } from "@/shared/kernel/result";

export class EscolhaDeDocumentoNaUra {
  constructor(
    private readonly documentos: DocumentosContratuaisPort,
    private readonly sessoes: SessaoAtendimentoPort,
    private readonly canal: CanalDaUra,
  ) {}

  async escolherTipo(conversa: Conversa, texto: string): Promise<Result<void, AppError>> {
    const modo = MODOS[texto];
    if (!modo) return this.canal.enviar(conversa.telefone, PERGUNTA_TIPO);

    const existentes = await this.carregar(conversa.contato);
    if (!existentes.ok) return existentes;
    const { contrato, alteracoes } = existentes.value;

    if (modo === "contrato") return this.entregarContrato(conversa, contrato);
    if (alteracoes.length === 0) return this.semAlteracoes(conversa, modo, contrato);
    if (alteracoes.length === 1) {
      return this.entregar(conversa, modo === "ambos" ? [contrato, alteracoes[0]] : alteracoes);
    }
    return this.mostrarPagina(
      conversa,
      { etapa: "alteracao", modo, pagina: 1, lista: impressaoDaLista(alteracoes) },
      alteracoes,
    );
  }

  async escolherAlteracao(
    conversa: Conversa,
    sessao: Extract<SessaoAtendimento, { etapa: "alteracao" }>,
    texto: string,
  ): Promise<Result<void, AppError>> {
    const existentes = await this.carregar(conversa.contato);
    if (!existentes.ok) return existentes;
    const { contrato, alteracoes } = existentes.value;
    if (alteracoes.length === 0) return this.canal.enviar(conversa.telefone, SEM_ALTERACOES);

    if (sessao.lista !== impressaoDaLista(alteracoes)) {
      return this.mostrarPagina(
        conversa,
        { ...sessao, pagina: 1, lista: impressaoDaLista(alteracoes) },
        alteracoes,
        LISTA_MUDOU,
      );
    }

    const exibida = paginar(alteracoes, sessao.pagina, ALTERACOES_POR_PAGINA);
    if (texto === COMANDO_MAIS && exibida.temMais) {
      return this.mostrarPagina(conversa, { ...sessao, pagina: exibida.pagina + 1 }, alteracoes);
    }

    const escolhida = exibida.escolher(texto);
    if (!escolhida) {
      return this.canal.enviar(conversa.telefone, listaDaPagina(alteracoes, exibida.pagina));
    }
    return this.entregar(conversa, sessao.modo === "ambos" ? [contrato, escolhida] : [escolhida]);
  }

  private async mostrarPagina(
    { telefone, chave }: Conversa,
    sessao: SessaoAtendimento & { etapa: "alteracao" },
    alteracoes: DocumentoContratual[],
    aviso = "",
  ): Promise<Result<void, AppError>> {
    const salva = await this.sessoes.salvar(chave, sessao);
    return salva.ok
      ? this.canal.enviar(telefone, `${aviso}${listaDaPagina(alteracoes, sessao.pagina)}`)
      : salva;
  }

  private async carregar(contato: ContatoIdentificado): Promise<Result<Documentos, AppError>> {
    const lista = await this.documentos.listar(contato.clienteId);
    if (!lista.ok) return lista;
    return ok({
      contrato: lista.value.find((documento) => documento.tipo === "contrato") ?? null,
      alteracoes: lista.value.filter((documento) => documento.tipo === "alteracao"),
    });
  }

  private async entregar(
    { telefone, chave }: Conversa,
    documentos: (DocumentoContratual | null)[],
  ): Promise<Result<void, AppError>> {
    const enviados = await this.enviarTodos(telefone, documentos);
    if (!enviados.ok) return enviados;
    await this.limparSessaoIgnorandoFalha(chave);
    return ok(undefined);
  }

  private async enviarTodos(
    telefone: string,
    documentos: (DocumentoContratual | null)[],
  ): Promise<Result<void, AppError>> {
    if (documentos.length === 0) return ok(undefined);
    const [primeiro, ...resto] = documentos;
    const enviado = primeiro
      ? await this.enviarDocumento(telefone, primeiro)
      : await this.canal.enviar(telefone, SEM_CONTRATO);
    return enviado.ok ? this.enviarTodos(telefone, resto) : enviado;
  }

  private entregarContrato(
    conversa: Conversa,
    contrato: DocumentoContratual | null,
  ): Promise<Result<void, AppError>> {
    if (!contrato) return this.canal.enviar(conversa.telefone, SEM_CONTRATO);
    return this.entregar(conversa, [contrato]);
  }

  private semAlteracoes(
    conversa: Conversa,
    modo: Modo,
    contrato: DocumentoContratual | null,
  ): Promise<Result<void, AppError>> {
    if (modo === "ambos" && contrato) return this.entregar(conversa, [contrato]);
    return this.canal.enviar(conversa.telefone, SEM_ALTERACOES);
  }

  private async limparSessaoIgnorandoFalha(chave: string): Promise<void> {
    await this.sessoes.limpar(chave);
  }

  private async enviarDocumento(
    telefone: string,
    documento: DocumentoContratual,
  ): Promise<Result<void, AppError>> {
    const link = await this.documentos.linkTemporario(documento.caminho);
    if (!link.ok) return link;
    const extensao = /\.[A-Za-z0-9]+$/.exec(documento.caminho)?.[0] ?? "";
    return this.canal.despacharDocumento({
      telefone,
      url: link.value,
      nomeArquivo: `${descreverDocumento(documento)}${extensao}`,
    });
  }
}
