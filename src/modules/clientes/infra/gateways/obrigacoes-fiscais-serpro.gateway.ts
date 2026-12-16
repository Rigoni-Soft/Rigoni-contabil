import { request } from "node:https";

import forge from "node-forge";
import { SignedXml } from "xml-crypto";
import { z } from "zod";

import type {
  AutorizacaoDto,
  GuiaDasDto,
  GuiaParcelamentoDto,
  ObrigacoesFiscaisPort,
  PedidoDas,
  PedidoGuiasParcelamento,
  RegimeDoSimples,
} from "@/modules/clientes/application/ports/out/obrigacoes-fiscais.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import {
  CODIGOS_DE_RECUSA_FISCAL,
  RecusaFiscalError,
  type CodigoDeRecusaFiscal,
} from "@/shared/errors/recusa-fiscal.error";
import { ServicoExternoError } from "@/shared/errors/servico-externo.error";
import { hojeIso, mesAnterior } from "@/shared/kernel/mes-atual";
import { err, ok, type Result } from "@/shared/kernel/result";

const TIMEOUT_MS = 15_000;
const TIPO_DE_IDENTIFICADOR_CNPJ_NO_SERPRO = 2;
const MARGEM_DE_RENOVACAO_DO_TOKEN_EM_SEGUNDOS = 60;
const STATUS_SEM_DADOS = [204, 404];
const TIPO_DE_IDENTIFICADOR_PF_NO_SERPRO = 1;
const MARGEM_DE_RENOVACAO_DO_TOKEN_PROCURADOR_MS = 60_000;
const C14N_URI = "http://www.w3.org/TR/2001/REC-xml-c14n-20010315";

const DAS_POR_REGIME: Record<
  RegimeDoSimples,
  { sistema: string; servico: string; dispensaProcurador: boolean }
> = {
  simples_nacional: { sistema: "PGDASD", servico: "GERARDAS12", dispensaProcurador: false },
  mei: { sistema: "PGMEI", servico: "GERARDASPDF21", dispensaProcurador: true },
};

type ServicosDoParcelamento = { sistema: string; consulta: string; emissao: string };
const PARCELAMENTO_POR_REGIME: Record<RegimeDoSimples, ServicosDoParcelamento> = {
  simples_nacional: { sistema: "PARCSN", consulta: "PARCELASPARAGERAR162", emissao: "GERARDAS161" },
  mei: { sistema: "PARCMEI", consulta: "PARCELASPARAGERAR202", emissao: "GERARDAS201" },
};

type Recusa = "sem_guias" | "parcela_indisponivel" | CodigoDeRecusaFiscal;
const RECUSA_POR_MENSAGEM: Record<string, Recusa> = {
  ER_E001: "sem_guias",
  ER_N003: "sem_guias",
  ER_N008: "sem_guias",
  ER_N005: "parcela_indisponivel",
  ER_N006: "parcela_indisponivel",
  ER_N015: "limite_de_parcelas",
  MSG_23018: "ja_pago",
  MSG_23019: "sem_debito",
  MSG_ISN_070: "sem_debito",
  MSG_23017: "abaixo_do_minimo",
  MSG_A0009: "abaixo_do_minimo",
  MSG_ISN_066: "abaixo_do_minimo",
  MSG_23015: "declaracao_nao_transmitida",
  MSG_ISN_005: "declaracao_nao_transmitida",
  MSG_ISN_027: "declaracao_nao_transmitida",
};
const CODIGO_DE_MENSAGEM = /ER_[EN]\d{3}|MSG_(?:ISN_\d{3}|A\d{4}|\d{5})/g;

type RespostaHttp = {
  status: number;
  corpo: string;
  headers?: { etag?: string; expires?: string };
};
export type RequisicaoHttp = {
  url: string;
  headers: Record<string, string>;
  corpo: string;
  pfx?: Buffer;
  passphrase?: string;
};
export type TransporteHttp = (req: RequisicaoHttp) => Promise<RespostaHttp>;

export type ProcuradorSerpro = {
  cpf: string;
  nome: string;
  nomeContratante: string;
  certificadoP12: Buffer;
  certificadoSenha: string;
};

export type CredenciaisSerpro = {
  urlAutenticacao: string;
  urlBase: string;
  cnpjEscritorio: string;
  procurador?: ProcuradorSerpro;
  acesso:
    | { tipo: "trial"; token: string }
    | {
        tipo: "producao";
        consumerKey: string;
        consumerSecret: string;
        certificadoP12: Buffer;
        certificadoSenha: string;
      };
};

export const transporteNode: TransporteHttp = (req) =>
  new Promise((resolve, reject) => {
    const chamada = request(
      req.url,
      {
        method: "POST",
        headers: { ...req.headers, "Content-Length": Buffer.byteLength(req.corpo) },
        pfx: req.pfx,
        passphrase: req.passphrase,
        timeout: TIMEOUT_MS,
      },
      (res) => {
        const partes: Buffer[] = [];
        res.on("data", (p: Buffer) => partes.push(p));
        res.on("end", () =>
          resolve({
            status: res.statusCode ?? 0,
            corpo: Buffer.concat(partes).toString("utf8"),
            headers: {
              ...(typeof res.headers.etag === "string" && { etag: res.headers.etag }),
              ...(typeof res.headers.expires === "string" && { expires: res.headers.expires }),
            },
          }),
        );
      },
    );
    chamada.on("timeout", () => chamada.destroy(new Error("timeout")));
    chamada.on("error", reject);
    chamada.end(req.corpo);
  });

const tokenSchema = z.object({
  access_token: z.string(),
  jwt_token: z.string(),
  expires_in: z.number(),
});

const umOuLista = <S extends z.ZodType>(s: S, lista = z.array(s).min(1)) =>
  z.union([s, lista]).transform((v) => (Array.isArray(v) ? v[0] : v));

const valorMonetario = z
  .union([z.number(), z.string().trim().min(1)])
  .transform((valor) => {
    if (typeof valor === "number") return valor;
    const limpo = valor.replace(/[^\d,.-]/g, "");
    return Number(limpo.includes(",") ? limpo.replaceAll(".", "").replace(",", ".") : limpo);
  })
  .pipe(z.number().finite());
const dataVencimento = z
  .string()
  .transform((valor) => {
    const brasileira = valor.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (brasileira) return `${brasileira[3]}${brasileira[2]}${brasileira[1]}`;
    const iso = valor.match(/^(\d{4})-(\d{2})-(\d{2})/);
    return iso ? `${iso[1]}${iso[2]}${iso[3]}` : valor;
  })
  .pipe(z.string().regex(/^\d{8}$/));
const detalhamentoSchema = z.object({
  dataVencimento,
  valores: z.object({
    total: valorMonetario,
    multa: valorMonetario.optional(),
    juros: valorMonetario.optional(),
  }),
});
const listaDeUmPeriodoSo = z.array(detalhamentoSchema).length(1);
const dasObjeto = z.preprocess(
  (valor) => {
    if (!valor || typeof valor !== "object" || Array.isArray(valor)) return valor;
    const dados = valor as Record<string, unknown>;
    let detalhamento: unknown = dados.detalhamento ?? dados.detalhamentoDas;
    if (typeof detalhamento === "string") {
      try {
        detalhamento = JSON.parse(detalhamento);
      } catch {}
    }
    return { ...dados, pdf: dados.pdf ?? dados.pdfBase64, detalhamento };
  },
  z.object({
    pdf: z.string(),
    detalhamento: umOuLista(detalhamentoSchema, listaDeUmPeriodoSo),
  }),
);
const dasSchema = umOuLista(dasObjeto);
const envelopeSchema = z.object({ dados: z.unknown().optional() });
const tokenProcuradorSchema = z.object({
  autenticar_procurador_token: z.string().min(1),
  data_hora_expiracao: z.string().nullish(),
});
const parcelamentoSchema = umOuLista(z.object({ docArrecadacaoPdfB64: z.string() }));
const parcelasSchema = z.object({
  listaParcela: z.array(
    z.object({ parcela: z.coerce.string().regex(/^\d{6}$/), valor: valorMonetario }),
  ),
});
const procuracoesSchema = z.array(z.object({ dtexpiracao: dataVencimento }));

const dataIso = (aaaammdd: string) =>
  `${aaaammdd.slice(0, 4)}-${aaaammdd.slice(4, 6)}-${aaaammdd.slice(6)}`;
const emCentavos = (reais: number) => Math.round(reais * 100);

export class ObrigacoesFiscaisSerproGateway implements ObrigacoesFiscaisPort {
  private token: { access: string; jwt: string; expiraEm: number } | null = null;
  private tokenEmVoo: Promise<{ access: string; jwt: string }> | null = null;
  private tokenProcurador: { token: string; expiraEm: number } | null = null;
  private tokenProcuradorEmVoo: Promise<string> | null = null;

  constructor(
    private readonly cred: CredenciaisSerpro,
    private readonly http: TransporteHttp = transporteNode,
    private readonly agora: () => Date = () => new Date(),
  ) {}

  async buscarDas(cnpj: string, pedido?: PedidoDas): Promise<Result<GuiaDasDto, AppError>> {
    const regime = pedido?.regime ?? "simples_nacional";
    const periodo = pedido?.periodo ? pedido.periodo.replace("-", "") : mesAnterior(this.agora());
    const { sistema, servico, dispensaProcurador } = DAS_POR_REGIME[regime];
    try {
      const das = dasSchema.parse(
        await this.chamar(
          "Emitir",
          cnpj,
          sistema,
          servico,
          "1.0",
          { periodoApuracao: periodo },
          dispensaProcurador,
        ),
      );
      const { valores, dataVencimento } = das.detalhamento;
      return ok({
        nomeArquivo: `das-${cnpj}-${periodo}.pdf`,
        pdfBase64: das.pdf,
        competencia: `${periodo.slice(0, 4)}-${periodo.slice(4)}`,
        valorCentavos: emCentavos(valores.total),
        ...(valores.multa !== undefined && { multaCentavos: emCentavos(valores.multa) }),
        ...(valores.juros !== undefined && { jurosCentavos: emCentavos(valores.juros) }),
        vencimento: dataIso(dataVencimento),
      });
    } catch (erro) {
      const exigeProcuracao = pedido !== undefined && !dispensaProcurador;
      return err(
        exigeProcuracao ? await this.falhaConferindoProcuracao(cnpj, erro) : falhaFiscal(erro),
      );
    }
  }

  async buscarGuiasParcelamento(
    cnpj: string,
    { regime, ignorar }: PedidoGuiasParcelamento,
  ): Promise<Result<GuiaParcelamentoDto[], AppError>> {
    const {
      sistema: idSistema,
      consulta: idConsulta,
      emissao: idEmissao,
    } = PARCELAMENTO_POR_REGIME[regime];
    const guias: GuiaParcelamentoDto[] = [];
    try {
      const parcelas = await this.comRecusa("sem_guias", [], async () => {
        const dados = await this.chamar("Consultar", cnpj, idSistema, idConsulta, "1.0", {});
        return dados === null ? [] : parcelasSchema.parse(dados).listaParcela;
      });
      for (const { parcela, valor } of parcelas.filter((p) => !ignorar.includes(p.parcela))) {
        const pdf = await this.comRecusa("parcela_indisponivel", null, async () => {
          const dados = await this.chamar("Emitir", cnpj, idSistema, idEmissao, "1.0", {
            parcelaParaEmitir: Number(parcela),
          });
          return dados === null ? null : parcelamentoSchema.parse(dados).docArrecadacaoPdfB64;
        });
        if (pdf === null) continue;
        guias.push({
          nomeArquivo: `parcelamento-${cnpj}-${parcela}.pdf`,
          pdfBase64: pdf,
          parcela,
          valorCentavos: emCentavos(valor),
        });
      }
      return ok(guias);
    } catch (erro) {
      if (guias.length > 0) return ok(guias);
      return err(await this.falhaConferindoProcuracao(cnpj, erro));
    }
  }

  private async falhaConferindoProcuracao(cnpj: string, erro: unknown): Promise<AppError> {
    if (erro instanceof ErroCertificadoProcurador) return falhaFiscal(erro);
    if (!recusaFiscalDe(erro)) {
      const autorizacao = await this.consultarAutorizacao(cnpj);
      if (autorizacao.ok && !autorizacao.value.vigente) {
        return new ForbiddenError("Cliente sem autorização vigente para consulta fiscal.");
      }
    }
    return falhaFiscal(erro);
  }

  private async comRecusa<T>(recusa: Recusa, quandoRecusa: T, fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (erro) {
      if (erro instanceof ErroSerpro && erro.recusa === recusa) return quandoRecusa;
      throw erro;
    }
  }

  async consultarAutorizacao(cnpj: string): Promise<Result<AutorizacaoDto, AppError>> {
    try {
      const { autorPedidoDados } = this.identidades(this.cred.procurador);
      const dados = await this.chamar("Consultar", cnpj, "PROCURACOES", "OBTERPROCURACAO41", "1", {
        outorgante: cnpj,
        tipoOutorgante: String(TIPO_DE_IDENTIFICADOR_CNPJ_NO_SERPRO),
        outorgado: autorPedidoDados.numero,
        tipoOutorgado: String(autorPedidoDados.tipo),
      });
      const hoje = hojeIso(this.agora()).replaceAll("-", "");
      const vigentes = procuracoesSchema
        .parse(dados ?? [])
        .map((p) => p.dtexpiracao)
        .filter((d) => d >= hoje)
        .sort();
      return ok(
        vigentes.length
          ? { vigente: true, dataExpiracao: dataIso(vigentes[vigentes.length - 1]) }
          : { vigente: false },
      );
    } catch (erro) {
      return err(falhaFiscal(erro));
    }
  }

  private async autenticar(): Promise<{ access: string; jwt: string }> {
    const { acesso } = this.cred;
    if (acesso.tipo === "trial") return { access: acesso.token, jwt: "" };
    if (this.token && this.token.expiraEm > Date.now()) return this.token;
    this.tokenEmVoo ??= this.autenticarNovo(acesso).finally(() => {
      this.tokenEmVoo = null;
    });
    return this.tokenEmVoo;
  }

  private async autenticarNovo(
    acesso: Extract<CredenciaisSerpro["acesso"], { tipo: "producao" }>,
  ): Promise<{ access: string; jwt: string }> {
    const basico = Buffer.from(`${acesso.consumerKey}:${acesso.consumerSecret}`).toString("base64");
    const r = await this.http({
      url: this.cred.urlAutenticacao,
      headers: {
        Authorization: `Basic ${basico}`,
        "Role-Type": "TERCEIROS",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      corpo: "grant_type=client_credentials",
      pfx: acesso.certificadoP12,
      passphrase: acesso.certificadoSenha,
    });
    if (r.status !== 200) throw new ErroSerpro(`Autenticação no Serpro respondeu ${r.status}.`);
    const t = tokenSchema.parse(JSON.parse(r.corpo));
    this.token = {
      access: t.access_token,
      jwt: t.jwt_token,
      expiraEm: Date.now() + (t.expires_in - MARGEM_DE_RENOVACAO_DO_TOKEN_EM_SEGUNDOS) * 1000,
    };
    return this.token;
  }

  private async tokenProcuradorDe(procurador: ProcuradorSerpro): Promise<string> {
    if (
      this.tokenProcurador &&
      this.tokenProcurador.expiraEm - MARGEM_DE_RENOVACAO_DO_TOKEN_PROCURADOR_MS >
        this.agora().getTime()
    ) {
      return this.tokenProcurador.token;
    }
    this.tokenProcuradorEmVoo ??= this.gerarTokenProcurador(procurador).finally(() => {
      this.tokenProcuradorEmVoo = null;
    });
    return this.tokenProcuradorEmVoo;
  }

  private async gerarTokenProcurador(
    procurador: ProcuradorSerpro,
    repetirSe401 = true,
  ): Promise<string> {
    const xml = montarTermoDeAutorizacao({
      cnpjContratante: this.cred.cnpjEscritorio,
      nomeContratante: procurador.nomeContratante,
      cpfProcurador: procurador.cpf,
      nomeProcurador: procurador.nome,
      hoje: hojeIso(this.agora()).replaceAll("-", ""),
    });
    const xmlAssinado = assinarTermoDeAutorizacao(xml, procurador, this.agora());
    const { access, jwt } = await this.autenticar();
    const { contratante, autorPedidoDados } = this.identidades(procurador);
    const r = await this.http({
      url: `${this.cred.urlBase}/Apoiar`,
      headers: {
        Authorization: `Bearer ${access}`,
        ...(jwt && { jwt_token: jwt }),
        "Content-Type": "application/json",
      },
      corpo: JSON.stringify({
        contratante,
        autorPedidoDados,
        contribuinte: autorPedidoDados,
        pedidoDados: {
          idSistema: "AUTENTICAPROCURADOR",
          idServico: "ENVIOXMLASSINADO81",
          versaoSistema: "1.0",
          dados: JSON.stringify({
            xml: Buffer.from(xmlAssinado, "utf8").toString("base64"),
          }),
        },
      }),
    });
    if (r.status === 401 && repetirSe401) {
      this.descartarTokenOAuthSeIgual(access);
      return this.gerarTokenProcurador(procurador, false);
    }
    if (r.status === 304) {
      const token = tokenDoCabecalhoEtag(r.headers?.etag);
      if (!token) {
        const formato = r.headers?.etag?.replace(/[\p{L}\d]/gu, "x") ?? "ausente";
        throw new ErroSerpro(`Serpro não devolveu o token do procurador (etag: ${formato}).`);
      }
      this.tokenProcurador = {
        token,
        expiraEm: expiraEmDoCabecalho(r.headers?.expires, this.agora()),
      };
      return token;
    }
    if (r.status !== 200) {
      registrarResposta(r);
      throw new ErroSerpro(
        `Serviço fiscal respondeu ${r.status} em AUTENTICAPROCURADOR/ENVIOXMLASSINADO81.`,
      );
    }
    let dadosBrutos: unknown;
    try {
      dadosBrutos = this.dadosDaResposta(r.corpo);
    } catch {
      throw new ErroSerpro("Serpro não devolveu os dados do token do procurador.");
    }
    const dados = tokenProcuradorSchema.parse(dadosBrutos);
    this.tokenProcurador = {
      token: dados.autenticar_procurador_token,
      expiraEm: expiracaoDoTokenProcurador(dados.data_hora_expiracao, this.agora()),
    };
    return dados.autenticar_procurador_token;
  }

  private descartarTokenOAuthSeIgual(access: string): void {
    if (this.token?.access === access) this.token = null;
  }

  private identidades(procurador?: ProcuradorSerpro): {
    contratante: { numero: string; tipo: number };
    autorPedidoDados: { numero: string; tipo: number };
  } {
    const contratante = {
      numero: this.cred.cnpjEscritorio,
      tipo: TIPO_DE_IDENTIFICADOR_CNPJ_NO_SERPRO,
    };
    return {
      contratante,
      autorPedidoDados: procurador
        ? { numero: procurador.cpf, tipo: TIPO_DE_IDENTIFICADOR_PF_NO_SERPRO }
        : contratante,
    };
  }

  private dadosDaResposta(corpo: string, listaVaziaEhFalha = false): unknown {
    const { dados: emitido } = envelopeSchema.parse(JSON.parse(corpo));
    const vazio = !emitido || emitido === "[]" || (Array.isArray(emitido) && emitido.length === 0);
    const recusa = vazio ? recusaDaResposta(corpo) : undefined;
    if (recusa || !emitido || (vazio && listaVaziaEhFalha)) {
      if (!recusa) registrarResposta({ status: 200, corpo });
      throw new ErroSerpro(`Serviço fiscal não devolveu dados${motivoDaResposta(corpo)}`, recusa);
    }
    return typeof emitido === "string" ? JSON.parse(emitido) : emitido;
  }

  private async chamar(
    operacao: "Emitir" | "Consultar",
    contribuinte: string,
    idSistema: string,
    idServico: string,
    versaoSistema: string,
    dados: Record<string, unknown>,
    dispensaProcurador = false,
    repetirSe401 = true,
  ): Promise<unknown> {
    const { access, jwt } = await this.autenticar();
    const procuradorEfetivo = dispensaProcurador ? undefined : this.cred.procurador;
    const tokenProcurador = procuradorEfetivo
      ? await this.tokenProcuradorDe(procuradorEfetivo)
      : null;
    const { contratante, autorPedidoDados } = this.identidades(procuradorEfetivo);
    const r = await this.http({
      url: `${this.cred.urlBase}/${operacao}`,
      headers: {
        Authorization: `Bearer ${access}`,
        ...(jwt && { jwt_token: jwt }),
        ...(tokenProcurador && { autenticar_procurador_token: tokenProcurador }),
        "Content-Type": "application/json",
      },
      corpo: JSON.stringify({
        contratante,
        autorPedidoDados,
        contribuinte: { numero: contribuinte, tipo: TIPO_DE_IDENTIFICADOR_CNPJ_NO_SERPRO },
        pedidoDados: { idSistema, idServico, versaoSistema, dados: JSON.stringify(dados) },
      }),
    });
    if (r.status === 401 && repetirSe401) {
      this.descartarTokenOAuthSeIgual(access);
      if (this.tokenProcurador?.token === tokenProcurador) this.tokenProcurador = null;
      return this.chamar(
        operacao,
        contribuinte,
        idSistema,
        idServico,
        versaoSistema,
        dados,
        dispensaProcurador,
        false,
      );
    }
    if (STATUS_SEM_DADOS.includes(r.status)) return null;
    if (r.status !== 200) {
      registrarResposta(r);
      throw new ErroSerpro(
        `Serviço fiscal respondeu ${r.status} em ${idSistema}/${idServico}.`,
        recusaDaResposta(r.corpo),
      );
    }
    return this.dadosDaResposta(r.corpo, idSistema !== "PROCURACOES");
  }
}

const TEXTO_DO_TERMO =
  "Autorizo a empresa CONTRATANTE, identificada neste termo de autorização como DESTINATÁRIO, a executar as requisições dos serviços web disponibilizados pela API INTEGRA CONTADOR, onde terei o papel de AUTOR PEDIDO DE DADOS no corpo da mensagem enviada na requisição do serviço web. Esse termo de autorização está assinado digitalmente com o certificado digital do PROCURADOR ou OUTORGADO DO CONTRIBUINTE responsável, identificado como AUTOR DO PEDIDO DE DADOS.";
const TEXTO_DO_AVISO_LEGAL =
  "O acesso a estas informações foi autorizado pelo próprio PROCURADOR ou OUTORGADO DO CONTRIBUINTE, responsável pela informação, via assinatura digital. É dever do destinatário da autorização e consumidor deste acesso observar a adoção de base legal para o tratamento dos dados recebidos conforme artigos 7º ou 11º da LGPD (Lei n.º 13.709, de 14 de agosto de 2018), aos direitos do titular dos dados (art. 9º, 17 e 18, da LGPD) e aos princípios que norteiam todos os tratamentos de dados no Brasil (art. 6º, da LGPD).";
const TEXTO_DA_FINALIDADE =
  "A finalidade única e exclusiva desse TERMO DE AUTORIZAÇÃO, é garantir que o CONTRATANTE apresente a API INTEGRA CONTADOR esse consentimento do PROCURADOR ou OUTORGADO DO CONTRIBUINTE assinado digitalmente, para que possa realizar as requisições dos serviços web da API INTEGRA CONTADOR em nome do AUTOR PEDIDO DE DADOS (PROCURADOR ou OUTORGADO DO CONTRIBUINTE).";

export function montarTermoDeAutorizacao(entrada: {
  cnpjContratante: string;
  nomeContratante: string;
  cpfProcurador: string;
  nomeProcurador: string;
  hoje: string;
}): string {
  return (
    '<?xml version="1.0" encoding="UTF-8"?>' +
    "<termoDeAutorizacao><dados>" +
    '<sistema id="API Integra Contador"/>' +
    `<termo texto="${escaparAtributoXml(TEXTO_DO_TERMO)}"/>` +
    `<avisoLegal texto="${escaparAtributoXml(TEXTO_DO_AVISO_LEGAL)}"/>` +
    `<finalidade texto="${escaparAtributoXml(TEXTO_DA_FINALIDADE)}"/>` +
    `<dataAssinatura data="${entrada.hoje}"/>` +
    `<vigencia data="${vigenciaUmAnoDepois(entrada.hoje)}"/>` +
    `<destinatario nome="${escaparAtributoXml(entrada.nomeContratante)}" numero="${entrada.cnpjContratante}" papel="contratante" tipo="PJ"/>` +
    `<assinadoPor nome="${escaparAtributoXml(entrada.nomeProcurador)}" numero="${entrada.cpfProcurador}" papel="autor pedido de dados" tipo="PF"/>` +
    "</dados></termoDeAutorizacao>"
  );
}

export function assinarTermoDeAutorizacao(
  xml: string,
  procurador: Pick<ProcuradorSerpro, "certificadoP12" | "certificadoSenha">,
  agora: Date = new Date(),
): string {
  const { chavePrivadaPem, certificadoPem } = chavesDoProcurador(procurador, agora);
  const assinatura = new SignedXml({
    privateKey: chavePrivadaPem,
    publicCert: certificadoPem,
    canonicalizationAlgorithm: C14N_URI,
    signatureAlgorithm: "http://www.w3.org/2001/04/xmldsig-more#rsa-sha256",
  });
  assinatura.addReference({
    xpath: "/*",
    isEmptyUri: true,
    digestAlgorithm: "http://www.w3.org/2001/04/xmlenc#sha256",
    transforms: ["http://www.w3.org/2000/09/xmldsig#enveloped-signature", C14N_URI],
  });
  try {
    assinatura.computeSignature(xml, {
      location: { reference: "/termoDeAutorizacao/dados", action: "after" },
    });
  } catch {
    throw new ErroCertificadoProcurador(
      "Termo de autorização do procurador não pôde ser assinado.",
    );
  }
  return assinatura.getSignedXml();
}

function chavesDoProcurador(
  procurador: Pick<ProcuradorSerpro, "certificadoP12" | "certificadoSenha">,
  agora: Date,
): {
  chavePrivadaPem: string;
  certificadoPem: string;
} {
  try {
    const asn1 = forge.asn1.fromDer(
      forge.util.createBuffer(procurador.certificadoP12.toString("latin1")),
    );
    const p12 = forge.pkcs12.pkcs12FromAsn1(asn1, procurador.certificadoSenha);
    const bags = (oid: string) => p12.getBags({ bagType: oid })[oid] ?? [];
    const chaves = bags(forge.pki.oids.pkcs8ShroudedKeyBag);
    const certificados = bags(forge.pki.oids.certBag);
    for (const bag of chaves) {
      const chave = bag.key;
      if (!chave) continue;
      const chavePrivada = chave as forge.pki.rsa.PrivateKey;
      const folha = certificados.find((item) => {
        if (!item.cert) return false;
        const chavePublica = item.cert.publicKey as forge.pki.rsa.PublicKey;
        const modulo = chavePublica.n.toString();
        const expoente = chavePublica.e.toString();
        return modulo === chavePrivada.n.toString() && expoente === chavePrivada.e.toString();
      });
      if (folha?.cert) {
        const { notBefore, notAfter } = folha.cert.validity;
        if (agora < notBefore || agora > notAfter) {
          throw new ErroCertificadoProcurador(
            "Certificado do procurador vencido ou ainda não válido.",
          );
        }
        return {
          chavePrivadaPem: forge.pki.privateKeyToPem(chave),
          certificadoPem: forge.pki.certificateToPem(folha.cert),
        };
      }
    }
    throw new Error("sem par chave-certificado");
  } catch (erro) {
    throw erro instanceof ErroCertificadoProcurador
      ? erro
      : new ErroCertificadoProcurador(
          "Certificado do procurador não pôde ser lido com a senha informada.",
        );
  }
}

function tokenDoCabecalhoEtag(etag: string | undefined): string | null {
  return etag?.match(/[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}/i)?.[0] ?? null;
}

function proximaMeiaNoiteBrasilia(agora: Date): number {
  const [ano, mes, dia] = hojeIso(agora).split("-").map(Number);
  return Date.UTC(ano, mes - 1, dia + 1, 3);
}

function expiraEmDoCabecalho(expires: string | undefined, agora: Date): number {
  const convertido = expires ? Date.parse(expires) : Number.NaN;
  return Number.isNaN(convertido) ? proximaMeiaNoiteBrasilia(agora) : convertido;
}

function expiracaoDoTokenProcurador(valor: string | null | undefined, agora: Date): number {
  const convertido = valor
    ? Date.parse(/(Z|[+-]\d{2}:?\d{2})$/i.test(valor) ? valor : `${valor}-03:00`)
    : Number.NaN;
  return Number.isNaN(convertido) ? proximaMeiaNoiteBrasilia(agora) : convertido;
}

const escaparAtributoXml = (valor: string): string =>
  valor
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;")
    .replaceAll(">", "&gt;");

function vigenciaUmAnoDepois(hoje: string): string {
  const ano = Number(hoje.slice(0, 4)) + 1;
  const mes = Number(hoje.slice(4, 6));
  const dia = Number(hoje.slice(6, 8));
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  if (data.getUTCMonth() !== mes - 1) data.setUTCDate(0);
  const doisDigitos = (n: number) => String(n).padStart(2, "0");
  return `${data.getUTCFullYear()}${doisDigitos(data.getUTCMonth() + 1)}${doisDigitos(
    data.getUTCDate(),
  )}`;
}

const DOCUMENTO_CITADO = /\d[\d./-]{9,}\d/g;

function registrarResposta({ status, corpo }: RespostaHttp): void {
  console.error(
    `[serpro] resposta ${status}:`,
    corpo.replace(DOCUMENTO_CITADO, "***").slice(0, 600),
  );
}

const mensagensSchema = z.object({
  mensagens: z.array(z.object({ codigo: z.string(), texto: z.string() })).min(1),
});

function motivoDaResposta(corpo: string): string {
  const lido = mensagensSchema.safeParse(JSON.parse(corpo));
  if (!lido.success) return ".";
  const motivo = lido.data.mensagens.map((m) => `${m.codigo} ${m.texto}`).join("; ");
  return `: ${motivo.replace(DOCUMENTO_CITADO, "***").slice(0, 400)}`;
}

function recusaDaResposta(corpo: string): Recusa | undefined {
  const codigos = corpo.match(CODIGO_DE_MENSAGEM) ?? [];
  return codigos.map((codigo) => RECUSA_POR_MENSAGEM[codigo]).find(Boolean);
}

function recusaFiscalDe(erro: unknown): CodigoDeRecusaFiscal | undefined {
  const recusa = erro instanceof ErroSerpro ? erro.recusa : undefined;
  return CODIGOS_DE_RECUSA_FISCAL.find((codigo) => codigo === recusa);
}

// A causa vai ao log do servidor, nunca ao usuário. Sem valores: um ZodError carregaria o dado
// recebido (CNPJ, PDF) na mensagem, então só caminho e código de cada problema.
function causaParaLog(erro: unknown): string {
  if (erro instanceof z.ZodError) {
    const coletar = (issues: z.ZodIssue[]): z.ZodIssue[] =>
      issues.flatMap((item) => [
        item,
        ...((item as unknown as { errors?: z.ZodIssue[][] }).errors?.flatMap(coletar) ?? []),
      ]);
    return coletar(erro.issues)
      .map((i) => `${i.path.join(".")}:${i.code}`)
      .join(", ");
  }
  if (erro instanceof ErroSerpro) return erro.message;
  const codigo = (erro as NodeJS.ErrnoException | undefined)?.code;
  return erro instanceof Error ? `${erro.name}${codigo ? ` ${codigo}` : ""}` : "erro desconhecido";
}

function falhaFiscal(erro: unknown): AppError {
  const recusa = recusaFiscalDe(erro);
  if (recusa) {
    console.warn("[serpro] recusa:", recusa);
    return new RecusaFiscalError(recusa);
  }
  console.error("[serpro] falha:", causaParaLog(erro));
  return new ServicoExternoError(
    erro instanceof ErroSerpro ? erro.message : "Serviço fiscal indisponível ou fora do contrato.",
  );
}

class ErroSerpro extends Error {
  constructor(
    message: string,
    readonly recusa?: Recusa,
  ) {
    super(message);
  }
}

class ErroCertificadoProcurador extends ErroSerpro {}
