import {
  AVISO_RECEPCAO_SEM_SETOR,
  COMANDO_MAIS,
  COMANDO_MENU,
  ESCOLHA_NAO_SEI_O_SETOR,
  GUIA_INDISPONIVEL,
  MAX_INVALIDOS,
  MENU_DA_URA,
  NUMERO_AMBIGUO,
  pedeUmaPessoa,
  PERGUNTA_TIPO,
  RESUMO_NAO_ESCOLHEU_SETOR,
  RESUMO_NUMERO_AMBIGUO,
  RESUMO_PEDIU_ATENDENTE_NO_MENU,
  RESUMO_SETOR_INVALIDO,
  ROTULO_NAO_SEI_O_SETOR,
  SEM_AUTORIZACAO_FISCAL,
  type MenuDoCliente,
} from "@/modules/atendimento/application/mensagens/textos-da-ura";
import type { AbrirAtendimentoPort } from "@/modules/atendimento/application/ports/in/abrir-atendimento.provider";
import type { AnexarMensagemAtendimentoPort } from "@/modules/atendimento/application/ports/in/anexar-mensagem-atendimento.provider";
import type { EntregarNaUraPort } from "@/modules/atendimento/application/ports/in/entregar-na-ura.provider";
import type {
  MensagemRecebida,
  ReceberMensagemPort,
} from "@/modules/atendimento/application/ports/in/receber-mensagem.provider";
import type { DocumentosContratuaisPort } from "@/modules/atendimento/application/ports/out/documentos-contratuais.provider";
import type { EnvioMensagemPort } from "@/modules/atendimento/application/ports/out/envio-mensagem.provider";
import type { FeriadosPort } from "@/modules/atendimento/application/ports/out/feriados.provider";
import type {
  GuiaFiscal,
  GuiasFiscaisPort,
  TipoGuia,
} from "@/modules/atendimento/application/ports/out/guias-fiscais.provider";
import type {
  ContatoIdentificado,
  IdentificacaoContatoPort,
} from "@/modules/atendimento/application/ports/out/identificacao-contato.provider";
import type { RegistroDeErrosPort } from "@/modules/atendimento/application/ports/out/registro-de-erros.provider";
import type { RelogioPort } from "@/modules/atendimento/application/ports/out/relogio.provider";
import type {
  SessaoAtendimento,
  SessaoAtendimentoPort,
} from "@/modules/atendimento/application/ports/out/sessao-atendimento.provider";
import type { SetoresProvider } from "@/modules/atendimento/application/ports/out/setores.provider";
import {
  CanalDaUra,
  origemDe,
  type Conversa,
} from "@/modules/atendimento/application/services/canal-da-ura.service";
import { EscolhaDeDocumentoNaUra } from "@/modules/atendimento/application/services/escolha-de-documento-na-ura.service";
import { IdentificacaoDeNovoContatoNaUra } from "@/modules/atendimento/application/services/identificacao-de-novo-contato-na-ura.service";
import {
  avisoDeFechado,
  estaAbertoEm,
} from "@/modules/atendimento/domain/services/expediente.service";
import { paginar } from "@/modules/atendimento/domain/services/paginacao.service";
import {
  listaDeSetores,
  SETORES_POR_PAGINA,
  setoresDaUra,
} from "@/modules/atendimento/domain/services/setores-da-ura.service";
import type { SetorOferecido } from "@/modules/atendimento/domain/value-objects/setor-oferecido.vo";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok, type Result } from "@/shared/kernel/result";
import { soDigitosNacionais } from "@/shared/kernel/telefone";

export class ReceberMensagem implements ReceberMensagemPort {
  private readonly canal: CanalDaUra;
  private readonly novoContato: IdentificacaoDeNovoContatoNaUra;
  private readonly documentosContratuais: EscolhaDeDocumentoNaUra;

  constructor(
    private readonly contatos: IdentificacaoContatoPort,
    envio: EnvioMensagemPort,
    documentos: DocumentosContratuaisPort,
    private readonly sessoes: SessaoAtendimentoPort,
    atendimentos: AbrirAtendimentoPort,
    private readonly mensagens: AnexarMensagemAtendimentoPort,
    private readonly relogio: RelogioPort,
    private readonly feriados: FeriadosPort,
    private readonly guias: GuiasFiscaisPort,
    private readonly dasNaUra: EntregarNaUraPort,
    private readonly parcelamentoNaUra: EntregarNaUraPort,
    private readonly erros: RegistroDeErrosPort,
    private readonly setores: SetoresProvider,
    private readonly menu: MenuDoCliente = MENU_DA_URA,
  ) {
    this.canal = new CanalDaUra(envio, sessoes, atendimentos, mensagens, setores);
    this.novoContato = new IdentificacaoDeNovoContatoNaUra(contatos, sessoes, this.canal);
    this.documentosContratuais = new EscolhaDeDocumentoNaUra(documentos, sessoes, this.canal);
  }

  async execute(mensagem: MensagemRecebida): Promise<Result<void, AppError>> {
    const chave = soDigitosNacionais(mensagem.telefone);
    if (!chave) return err(new ValidationError("Telefone da mensagem é obrigatório"));

    const anexada = await this.mensagens.execute({
      chave,
      mensagem: { autor: "contato", texto: mensagem.texto, idExterno: mensagem.id },
    });
    if (!anexada.ok) return anexada;
    if (anexada.value.anexada) return ok(undefined);

    const fechado = await this.avisarSeFechado(mensagem.telefone);
    if (fechado) return fechado;

    const contato = await this.contatos.identificar(chave);
    if (!contato.ok) return contato;
    const texto = mensagem.texto.trim().toLowerCase();

    const sessao = await this.sessoes.obter(chave);
    if (!sessao.ok) return sessao;
    if (contato.value === "ambiguo") {
      return this.canal.encaminhar(
        {
          telefone: mensagem.telefone,
          chave,
          idExterno: mensagem.id,
          textoDoContato: mensagem.texto,
          clienteId: null,
        },
        { resumo: RESUMO_NUMERO_AMBIGUO, aviso: NUMERO_AMBIGUO },
      );
    }
    if (!contato.value) {
      return this.novoContato.identificar(mensagem, chave, texto, sessao.value);
    }
    const conversa: Conversa = {
      contato: contato.value,
      telefone: mensagem.telefone,
      chave,
      idExterno: mensagem.id,
      texto: mensagem.texto,
    };
    if (texto === COMANDO_MENU) return this.reiniciarNoMenu(conversa, texto);
    if (sessao.value?.etapa === "tipo_documento")
      return this.documentosContratuais.escolherTipo(conversa, texto);
    if (sessao.value?.etapa === "alteracao") {
      return this.documentosContratuais.escolherAlteracao(conversa, sessao.value, texto);
    }
    if (sessao.value?.etapa === "setor") return this.escolherSetor(conversa, sessao.value, texto);
    if (texto === COMANDO_MAIS) {
      const atual = sessao.value?.etapa === "menu" ? sessao.value.pagina : 1;
      return this.mostrarMenu(conversa, atual + 1);
    }
    return this.responderMenu(conversa, texto);
  }

  private async reiniciarNoMenu(
    conversa: Conversa,
    texto: string,
  ): Promise<Result<void, AppError>> {
    const limpa = await this.sessoes.limpar(conversa.chave);
    if (!limpa.ok) return limpa;
    return this.responderMenu(conversa, texto);
  }

  private async avisarSeFechado(telefone: string): Promise<Result<void, AppError> | null> {
    const agora = this.relogio.agora();
    const extras = await this.feriados.listarDatas();
    if (!extras.ok) return extras;
    const feriados = new Set(extras.value);
    if (estaAbertoEm(agora, feriados)) return null;
    return this.canal.enviar(telefone, avisoDeFechado(agora, feriados));
  }

  private async responderMenu(conversa: Conversa, texto: string): Promise<Result<void, AppError>> {
    const acao = this.menu.acaoDe(texto);
    if (acao === "documentos") {
      const salva = await this.sessoes.salvar(conversa.chave, { etapa: "tipo_documento" });
      return salva.ok ? this.canal.enviar(conversa.telefone, PERGUNTA_TIPO) : salva;
    }
    if (acao === "atendente") return this.listarSetores(conversa);
    if (acao === "das") return this.entregarPelaUra(conversa, acao, this.dasNaUra);
    if (acao === "parcelamento") {
      return this.entregarPelaUra(conversa, acao, this.parcelamentoNaUra);
    }
    if (acao) return this.entregarGuia(conversa, acao);
    if (pedeUmaPessoa(texto))
      return this.paraRecepcaoSemSetor(conversa, RESUMO_PEDIU_ATENDENTE_NO_MENU);
    return this.mostrarMenu(conversa, 1);
  }

  private async mostrarMenu(
    { contato, telefone, chave }: Conversa,
    numero: number,
  ): Promise<Result<void, AppError>> {
    const { linhas, pagina, total } = this.menu.pagina(numero);
    const salva =
      total > 1 ? await this.sessoes.salvar(chave, { etapa: "menu", pagina }) : ok(undefined);
    if (!salva.ok) return salva;
    return this.canal.enviar(
      telefone,
      `Olá, ${contato.nome} (${contato.empresa})! Como podemos ajudar?\n${linhas}`,
    );
  }

  private async listarSetores(conversa: Conversa): Promise<Result<void, AppError>> {
    const setores = await this.setoresDoContato(conversa.contato);
    if (!setores.ok) return setores;
    return this.mostrarSetores(conversa, setores.value, { pagina: 1, invalidos: 0 });
  }

  private async setoresDoContato(
    contato: ContatoIdentificado,
  ): Promise<Result<SetorOferecido[], AppError>> {
    const regime = await this.contatos.regimeDoCliente(contato.clienteId);
    if (!regime.ok) return regime;
    const listados = await this.setores.listar();
    return listados.ok ? ok(setoresDaUra(listados.value.ativos, regime.value)) : listados;
  }

  private async mostrarSetores(
    { telefone, chave }: Conversa,
    setores: SetorOferecido[],
    posicao: { pagina: number; invalidos: number },
  ): Promise<Result<void, AppError>> {
    const salva = await this.sessoes.salvar(chave, { etapa: "setor", ...posicao });
    return salva.ok ? this.canal.enviar(telefone, listaDeSetores(setores, posicao.pagina)) : salva;
  }

  private async escolherSetor(
    conversa: Conversa,
    sessao: Extract<SessaoAtendimento, { etapa: "setor" }>,
    texto: string,
  ): Promise<Result<void, AppError>> {
    if (texto === ESCOLHA_NAO_SEI_O_SETOR || pedeUmaPessoa(texto)) {
      return this.paraRecepcaoSemSetor(
        conversa,
        RESUMO_NAO_ESCOLHEU_SETOR,
        texto === ESCOLHA_NAO_SEI_O_SETOR ? ROTULO_NAO_SEI_O_SETOR : undefined,
      );
    }

    const lista = await this.setoresDoContato(conversa.contato);
    if (!lista.ok) return lista;
    const setores = lista.value;
    const exibida = paginar(setores, sessao.pagina, SETORES_POR_PAGINA);
    if (texto === COMANDO_MAIS && exibida.temMais) {
      return this.mostrarSetores(conversa, setores, { pagina: exibida.pagina + 1, invalidos: 0 });
    }

    const escolhido = exibida.escolher(texto);
    if (escolhido) {
      const nome = escolhido.nome;
      return this.canal.encaminhar(origemDe(conversa, nome), {
        setor: escolhido.slug,
        resumo: `Cliente pediu o setor ${nome} pelo menu da URA.`,
        aviso: `Certo! Vamos te encaminhar para o setor ${nome}, que já vai te atender. Aguarde um instante, por favor.`,
      });
    }

    const invalidos = sessao.invalidos + 1;
    if (invalidos >= MAX_INVALIDOS)
      return this.paraRecepcaoSemSetor(conversa, RESUMO_SETOR_INVALIDO);
    return this.mostrarSetores(conversa, setores, { pagina: exibida.pagina, invalidos });
  }

  private paraRecepcaoSemSetor(
    conversa: Conversa,
    resumo: string,
    rotulo?: string,
  ): Promise<Result<void, AppError>> {
    return this.canal.encaminhar(origemDe(conversa, rotulo), {
      resumo,
      aviso: AVISO_RECEPCAO_SEM_SETOR,
    });
  }

  private async entregarGuia(
    { telefone, contato }: Conversa,
    tipo: TipoGuia,
  ): Promise<Result<void, AppError>> {
    let guia: Result<GuiaFiscal, AppError>;
    try {
      guia = await this.guias.buscar(contato.clienteId, tipo);
    } catch (erro) {
      return this.falhaInesperadaDaGuia(telefone, tipo, erro);
    }
    if (!guia.ok) return this.falhaDaGuia(telefone, tipo, guia.error);
    return this.canal.despacharDocumento({ telefone, ...guia.value });
  }

  private async entregarPelaUra(
    { telefone, contato }: Conversa,
    tipo: TipoGuia,
    caso: EntregarNaUraPort,
  ): Promise<Result<void, AppError>> {
    try {
      const entrega = await caso.execute({ clienteId: contato.clienteId, telefone });
      return entrega.ok ? entrega : this.falhaDaGuia(telefone, tipo, entrega.error);
    } catch (erro) {
      return this.falhaInesperadaDaGuia(telefone, tipo, erro);
    }
  }

  private falhaInesperadaDaGuia(telefone: string, tipo: TipoGuia, erro: unknown) {
    this.erros.registrar(
      `Falha inesperada ao buscar a guia ${tipo}:`,
      erro instanceof Error ? erro.message : "erro desconhecido",
    );
    return this.canal.enviar(telefone, GUIA_INDISPONIVEL);
  }

  private falhaDaGuia(telefone: string, tipo: TipoGuia, erro: AppError) {
    if (erro instanceof ForbiddenError) return this.canal.enviar(telefone, SEM_AUTORIZACAO_FISCAL);
    this.erros.registrar(`Falha ao buscar a guia ${tipo}:`, erro.message);
    return this.canal.enviar(telefone, GUIA_INDISPONIVEL);
  }
}
