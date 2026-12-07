import { request } from "node:https";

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

type ServicosDoParcelamento = { sistema: string; consulta: string; emissao: string };
const DAS_POR_REGIME: Record<RegimeDoSimples, { sistema: string; servico: string }> = {
  simples_nacional: { sistema: "PGDASD", servico: "GERARDAS12" },
  mei: { sistema: "PGMEI", servico: "GERARDASPDF21" },
};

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

type RespostaHttp = { status: number; corpo: string };
export type RequisicaoHttp = {
  url: string;
  headers: Record<string, string>;
  corpo: string;
  pfx?: Buffer;
  passphrase?: string;
};
export type TransporteHttp = (req: RequisicaoHttp) => Promise<RespostaHttp>;

export type CredenciaisSerpro = {
  urlAutenticacao: string;
  urlBase: string;
  cnpjEscritorio: string;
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
          resolve({ status: res.statusCode ?? 0, corpo: Buffer.concat(partes).toString("utf8") }),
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

const umOuLista = <S extends z.ZodType>(s: S) =>
  z.union([s, z.array(s).min(1)]).transform((v) => (Array.isArray(v) ? v[0] : v));

const dasSchema = umOuLista(
  z.object({
    pdf: z.string(),
    detalhamento: umOuLista(
      z.object({
        dataVencimento: z.string().regex(/^\d{8}$/),
        valores: z.object({
          total: z.number(),
          multa: z.number().optional(),
          juros: z.number().optional(),
        }),
      }),
    ),
  }),
);
const envelopeSchema = z.object({ dados: z.string().optional() });
const parcelamentoSchema = umOuLista(z.object({ docArrecadacaoPdfB64: z.string() }));
const parcelasSchema = z.object({
  listaParcela: z.array(
    z.object({ parcela: z.coerce.string().regex(/^\d{6}$/), valor: z.number() }),
  ),
});
const procuracoesSchema = z.array(z.object({ dtexpiracao: z.string().regex(/^\d{8}$/) }));

const dataIso = (aaaammdd: string) =>
  `${aaaammdd.slice(0, 4)}-${aaaammdd.slice(4, 6)}-${aaaammdd.slice(6)}`;
const semHifens = (data: string) => data.replaceAll("-", "");
const emCentavos = (reais: number) => Math.round(reais * 100);

export class ObrigacoesFiscaisSerproGateway implements ObrigacoesFiscaisPort {
  private token: { access: string; jwt: string; expiraEm: number } | null = null;

  constructor(
    private readonly cred: CredenciaisSerpro,
    private readonly http: TransporteHttp = transporteNode,
    private readonly agora: () => Date = () => new Date(),
  ) {}

  async buscarDas(cnpj: string, pedido?: PedidoDas): Promise<Result<GuiaDasDto, AppError>> {
    const regime = pedido?.regime ?? "simples_nacional";
    const periodo = pedido ? semHifens(pedido.periodo) : mesAnterior(this.agora());
    const consolidacao = pedido?.consolidacao;
    const { sistema, servico } = DAS_POR_REGIME[regime];
    try {
      const das = dasSchema.parse(
        await this.chamar("Emitir", cnpj, sistema, servico, "1.0", {
          periodoApuracao: periodo,
          ...(consolidacao && { dataConsolidacao: semHifens(consolidacao) }),
        }),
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
    } catch (e) {
      const exigeProcuracao = pedido !== undefined && regime === "simples_nacional";
      return err(exigeProcuracao ? await this.falhaDoCliente(cnpj, e) : falhaDeServico(e));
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
    } catch (e) {
      if (guias.length > 0) return ok(guias);
      return err(await this.falhaDoCliente(cnpj, e));
    }
  }

  private async falhaDoCliente(cnpj: string, e: unknown): Promise<AppError> {
    if (!recusaFiscalDe(e)) {
      const autorizacao = await this.consultarAutorizacao(cnpj);
      if (autorizacao.ok && !autorizacao.value.vigente) {
        return new ForbiddenError("Cliente sem autorização vigente para consulta fiscal.");
      }
    }
    return falhaDeServico(e);
  }

  private async comRecusa<T>(recusa: Recusa, quandoRecusa: T, fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (e) {
      if (e instanceof ErroSerpro && e.recusa === recusa) return quandoRecusa;
      throw e;
    }
  }

  async consultarAutorizacao(cnpj: string): Promise<Result<AutorizacaoDto, AppError>> {
    return this.executar(async () => {
      const dados = await this.chamar("Consultar", cnpj, "PROCURACOES", "OBTERPROCURACAO41", "1", {
        outorgante: cnpj,
        tipoOutorgante: String(TIPO_DE_IDENTIFICADOR_CNPJ_NO_SERPRO),
        outorgado: this.cred.cnpjEscritorio,
        tipoOutorgado: String(TIPO_DE_IDENTIFICADOR_CNPJ_NO_SERPRO),
      });
      const hoje = hojeIso(this.agora()).replaceAll("-", "");
      const vigentes = procuracoesSchema
        .parse(dados ?? [])
        .map((p) => p.dtexpiracao)
        .filter((d) => d >= hoje)
        .sort();
      return vigentes.length
        ? { vigente: true as const, dataExpiracao: dataIso(vigentes[vigentes.length - 1]) }
        : { vigente: false as const };
    });
  }

  private async executar<T>(fn: () => Promise<T>): Promise<Result<T, AppError>> {
    try {
      return ok(await fn());
    } catch (e) {
      return err(falhaDeServico(e));
    }
  }

  private async autenticar(): Promise<{ access: string; jwt: string }> {
    const { acesso } = this.cred;
    if (acesso.tipo === "trial") return { access: acesso.token, jwt: "" };
    if (this.token && this.token.expiraEm > Date.now()) return this.token;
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

  private async chamar(
    operacao: "Emitir" | "Consultar",
    contribuinte: string,
    idSistema: string,
    idServico: string,
    versaoSistema: string,
    dados: Record<string, unknown>,
    repetirSe401 = true,
  ): Promise<unknown> {
    const { access, jwt } = await this.autenticar();
    const escritorio = {
      numero: this.cred.cnpjEscritorio,
      tipo: TIPO_DE_IDENTIFICADOR_CNPJ_NO_SERPRO,
    };
    const r = await this.http({
      url: `${this.cred.urlBase}/${operacao}`,
      headers: {
        Authorization: `Bearer ${access}`,
        ...(jwt && { jwt_token: jwt }),
        "Content-Type": "application/json",
      },
      corpo: JSON.stringify({
        contratante: escritorio,
        autorPedidoDados: escritorio,
        contribuinte: { numero: contribuinte, tipo: TIPO_DE_IDENTIFICADOR_CNPJ_NO_SERPRO },
        pedidoDados: { idSistema, idServico, versaoSistema, dados: JSON.stringify(dados) },
      }),
    });
    if (r.status === 401 && repetirSe401) {
      this.token = null;
      return this.chamar(operacao, contribuinte, idSistema, idServico, versaoSistema, dados, false);
    }
    if (STATUS_SEM_DADOS.includes(r.status)) return null;
    if (r.status !== 200) {
      throw new ErroSerpro(`Serviço fiscal respondeu ${r.status}.`, recusaDaResposta(r.corpo));
    }
    const corpo: unknown = JSON.parse(r.corpo);
    const { dados: emitido } = envelopeSchema.parse(corpo);
    if (!emitido || emitido === "[]") {
      const recusa = recusaDaResposta(r.corpo);
      if (recusa || !emitido) throw new ErroSerpro("Serviço fiscal não devolveu dados.", recusa);
    }
    return JSON.parse(emitido);
  }
}

function recusaDaResposta(corpo: string): Recusa | undefined {
  const codigos = corpo.match(CODIGO_DE_MENSAGEM) ?? [];
  return codigos.map((codigo) => RECUSA_POR_MENSAGEM[codigo]).find(Boolean);
}

function recusaFiscalDe(e: unknown): CodigoDeRecusaFiscal | undefined {
  const recusa = e instanceof ErroSerpro ? e.recusa : undefined;
  return CODIGOS_DE_RECUSA_FISCAL.find((codigo) => codigo === recusa);
}

// A causa vai ao log do servidor, nunca ao usuário. Sem valores: um ZodError carregaria o dado
// recebido (CNPJ, PDF) na mensagem, então só caminho e código de cada problema.
function causaParaLog(e: unknown): string {
  if (e instanceof z.ZodError)
    return e.issues.map((i) => `${i.path.join(".")}:${i.code}`).join(", ");
  if (e instanceof ErroSerpro) return e.message;
  const codigo = (e as NodeJS.ErrnoException | undefined)?.code;
  return e instanceof Error ? `${e.name}${codigo ? ` ${codigo}` : ""}` : "erro desconhecido";
}

function falhaDeServico(e: unknown): AppError {
  const recusa = recusaFiscalDe(e);
  if (recusa) {
    console.warn("[serpro] recusa:", recusa);
    return new RecusaFiscalError(recusa);
  }
  console.error("[serpro] falha:", causaParaLog(e));
  return new ServicoExternoError(
    e instanceof ErroSerpro ? e.message : "Serviço fiscal indisponível ou fora do contrato.",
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
