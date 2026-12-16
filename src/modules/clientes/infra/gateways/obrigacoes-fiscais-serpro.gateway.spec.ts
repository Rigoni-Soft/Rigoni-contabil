import forge from "node-forge";
import { SignedXml } from "xml-crypto";

import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ServicoExternoError } from "@/shared/errors/servico-externo.error";

import {
  assinarTermoDeAutorizacao,
  montarTermoDeAutorizacao,
  ObrigacoesFiscaisSerproGateway,
  type RequisicaoHttp,
  type TransporteHttp,
} from "./obrigacoes-fiscais-serpro.gateway";

const CRED = {
  urlAutenticacao: "https://auth.test/authenticate",
  urlBase: "https://api.test/v1",
  cnpjEscritorio: "11222333000181",
  acesso: {
    tipo: "producao" as const,
    consumerKey: "k",
    consumerSecret: "s",
    certificadoP12: Buffer.from("p12"),
    certificadoSenha: "senha",
  },
};
beforeEach(() => {
  jest
    .spyOn(console, "error")
    .mockImplementation(() => undefined)
    .mockClear();
  jest
    .spyOn(console, "warn")
    .mockImplementation(() => undefined)
    .mockClear();
});

const CLIENTE = "11444777000161";
const AGORA = () => new Date("2026-01-15T15:00:00Z");

const PEDIDO = { regime: "simples_nacional" as const, ignorar: [] as string[] };

const token = {
  status: 200,
  corpo: JSON.stringify({ access_token: "a", jwt_token: "j", expires_in: 2000 }),
};
const envelope = (dados: unknown) => ({
  status: 200,
  corpo: JSON.stringify({ dados: JSON.stringify(dados) }),
});
const envelopeObjeto = (dados: unknown) => ({
  status: 200,
  corpo: JSON.stringify({ dados }),
});

type RespostaDeTeste = Awaited<ReturnType<TransporteHttp>>;

function httpDeTeste(...respostas: RespostaDeTeste[]) {
  const http = jest.fn<ReturnType<TransporteHttp>, [RequisicaoHttp]>();
  respostas.forEach((r) => http.mockResolvedValueOnce(r));
  return http;
}

function gateway(...respostas: RespostaDeTeste[]) {
  const http = httpDeTeste(...respostas);
  return { http, gw: new ObrigacoesFiscaisSerproGateway(CRED, http, AGORA) };
}

function certificadoDeTeste(validade?: { notBefore: Date; notAfter: Date }) {
  const keys = forge.pki.rsa.generateKeyPair(2048);
  const cert = forge.pki.createCertificate();
  cert.publicKey = keys.publicKey;
  cert.serialNumber = "01";
  cert.validity.notBefore = validade?.notBefore ?? new Date("2026-01-01T00:00:00Z");
  cert.validity.notAfter = validade?.notAfter ?? new Date("2027-01-01T00:00:00Z");
  const attrs = [{ name: "commonName", value: "Teste Procurador" }];
  cert.setSubject(attrs);
  cert.setIssuer(attrs);
  cert.sign(keys.privateKey, forge.md.sha256.create());
  const asn1 = forge.pkcs12.toPkcs12Asn1(keys.privateKey, [cert], "senha-teste", {
    algorithm: "3des",
  });
  return {
    pfx: Buffer.from(forge.asn1.toDer(asn1).getBytes(), "latin1"),
    certificadoPem: forge.pki.certificateToPem(cert),
  };
}
const CERTIFICADO_TESTE = certificadoDeTeste();

describe("ObrigacoesFiscaisSerproGateway", () => {
  it("autentica com e-CNPJ e pede o DAS do mês anterior, convertendo para o contrato neutro", async () => {
    const { http, gw } = gateway(
      token,
      envelope([
        {
          pdf: "JVBERg==",
          detalhamento: {
            periodoApuracao: "202512",
            numeroDocumento: "1",
            dataVencimento: "20260120",
            valores: { total: 1234.56 },
          },
        },
      ]),
    );

    const r = await gw.buscarDas(CLIENTE);

    expect(r).toEqual({
      ok: true,
      value: {
        nomeArquivo: `das-${CLIENTE}-202512.pdf`,
        pdfBase64: "JVBERg==",
        competencia: "2025-12",
        valorCentavos: 123456,
        vencimento: "2026-01-20",
      },
    });
    expect(http.mock.calls[0][0].url).toBe(CRED.urlAutenticacao);
    expect(http.mock.calls[0][0].pfx).toEqual(CRED.acesso.certificadoP12);
    expect(http.mock.calls[1][0].url).toBe("https://api.test/v1/Emitir");
    const corpo = JSON.parse(http.mock.calls[1][0].corpo);
    expect(corpo.contribuinte.numero).toBe(CLIENTE);
    expect(corpo.pedidoDados).toMatchObject({ idSistema: "PGDASD", idServico: "GERARDAS12" });
    expect(JSON.parse(corpo.pedidoDados.dados)).toEqual({ periodoApuracao: "202512" });
  });

  it("aceita dados como objeto, como na resposta de produção", async () => {
    const { gw } = gateway(
      token,
      envelopeObjeto([
        {
          pdf: "JVBERg==",
          detalhamento: {
            periodoApuracao: "202512",
            numeroDocumento: "1",
            dataVencimento: "20260120",
            valores: { total: 1234.56 },
          },
        },
      ]),
    );

    const r = await gw.buscarDas(CLIENTE);

    expect(r).toEqual({
      ok: true,
      value: {
        nomeArquivo: `das-${CLIENTE}-202512.pdf`,
        pdfBase64: "JVBERg==",
        competencia: "2025-12",
        valorCentavos: 123456,
        vencimento: "2026-01-20",
      },
    });
  });

  it("aceita dados como objeto único, sem lista", async () => {
    const { gw } = gateway(
      token,
      envelopeObjeto({
        pdf: "JVBERg==",
        detalhamento: {
          periodoApuracao: "202512",
          numeroDocumento: "1",
          dataVencimento: "20260120",
          valores: { total: 1234.56 },
        },
      }),
    );

    const r = await gw.buscarDas(CLIENTE);

    expect(r.ok && r.value.vencimento).toBe("2026-01-20");
  });

  it("lista vazia como objeto falha como falha do serviço, igual à string", async () => {
    const { gw } = gateway(token, envelopeObjeto([]));

    const r = await gw.buscarDas(CLIENTE);

    expect(!r.ok && r.error).toBeInstanceOf(ServicoExternoError);
  });

  describe("guias de parcelamento", () => {
    const lista = (...parcelas: [number, number][]) =>
      envelope({ listaParcela: parcelas.map(([parcela, valor]) => ({ parcela, valor })) });
    const pdf = envelope({ docArrecadacaoPdfB64: "JVBERg==" });
    const recusa = (er: string, status = 400) => ({
      status,
      corpo: JSON.stringify({ mensagens: [{ codigo: `[Aviso-PARCSN-${er}]`, texto: "..." }] }),
    });
    const servico = (http: jest.Mock, n: number) =>
      JSON.parse(http.mock.calls[n][0].corpo).pedidoDados.idServico;

    it("lista as parcelas emitíveis e emite uma guia por parcela, sem consultar a autorização", async () => {
      const { http, gw } = gateway(token, lista([202512, 100.5], [202601, 200]), pdf, pdf);

      const r = await gw.buscarGuiasParcelamento(CLIENTE, PEDIDO);

      expect(r).toEqual({
        ok: true,
        value: [
          {
            nomeArquivo: `parcelamento-${CLIENTE}-202512.pdf`,
            pdfBase64: "JVBERg==",
            parcela: "202512",
            valorCentavos: 10050,
          },
          {
            nomeArquivo: `parcelamento-${CLIENTE}-202601.pdf`,
            pdfBase64: "JVBERg==",
            parcela: "202601",
            valorCentavos: 20000,
          },
        ],
      });
      expect(http).toHaveBeenCalledTimes(4);
      expect([1, 2, 3].map((n) => servico(http, n))).toEqual([
        "PARCELASPARAGERAR162",
        "GERARDAS161",
        "GERARDAS161",
      ]);
      expect(http.mock.calls[2][0].url).toBe("https://api.test/v1/Emitir");
      expect(JSON.parse(JSON.parse(http.mock.calls[3][0].corpo).pedidoDados.dados)).toEqual({
        parcelaParaEmitir: 202601,
      });
    });

    it("o regime escolhe o PARC: SN em PARCSN, MEI em PARCMEI", async () => {
      for (const [regime, sistema, consulta, emissao] of [
        ["simples_nacional", "PARCSN", "PARCELASPARAGERAR162", "GERARDAS161"],
        ["mei", "PARCMEI", "PARCELASPARAGERAR202", "GERARDAS201"],
      ] as const) {
        const { http, gw } = gateway(token, lista([202601, 1]), pdf);

        const r = await gw.buscarGuiasParcelamento(CLIENTE, { ...PEDIDO, regime });

        expect(r.ok && r.value).toHaveLength(1);
        for (const n of [1, 2]) {
          expect(JSON.parse(http.mock.calls[n][0].corpo).pedidoDados).toMatchObject({
            idSistema: sistema,
            idServico: n === 1 ? consulta : emissao,
          });
        }
      }
    });

    it("não emite (nem paga) as parcelas já entregues", async () => {
      const { http, gw } = gateway(token, lista([202512, 1], [202601, 2]), pdf);

      const r = await gw.buscarGuiasParcelamento(CLIENTE, { ...PEDIDO, ignorar: ["202512"] });

      expect(r.ok && r.value.map((g) => g.parcela)).toEqual(["202601"]);
      expect(http).toHaveBeenCalledTimes(3);
    });

    it.each([
      ["lista vazia", lista()],
      ["sem parcelamento ativo (ER_E001)", recusa("ER_E001")],
      ["sem saldo devedor (ER_N003)", recusa("ER_N003")],
      ["sem dados (404)", { status: 404, corpo: "" }],
    ])("%s: nenhuma guia, e nenhuma emissão", async (_caso, resposta) => {
      const { http, gw } = gateway(token, resposta);

      const r = await gw.buscarGuiasParcelamento(CLIENTE, PEDIDO);

      expect(r).toEqual({ ok: true, value: [] });
      expect(http).toHaveBeenCalledTimes(2);
    });

    it("parcela que o Serpro ainda não emite (ER_N005/ER_N006) fica de fora, as outras seguem", async () => {
      const { gw } = gateway(
        token,
        lista([202512, 1], [202601, 2], [202602, 3]),
        recusa("ER_N006"),
        pdf,
        recusa("ER_N005"),
      );

      const r = await gw.buscarGuiasParcelamento(CLIENTE, PEDIDO);

      expect(r.ok && r.value.map((g) => g.parcela)).toEqual(["202601"]);
    });

    it("queda no meio devolve as guias já baixadas; as outras vêm na próxima rodada", async () => {
      const { gw } = gateway(token, lista([202512, 1], [202601, 2]), pdf, {
        status: 500,
        corpo: "",
      });

      const r = await gw.buscarGuiasParcelamento(CLIENTE, PEDIDO);

      expect(r.ok && r.value.map((g) => g.parcela)).toEqual(["202512"]);
    });

    it("falha sem nenhuma guia consulta a autorização uma vez: vencida vira ForbiddenError", async () => {
      const { http, gw } = gateway(token, { status: 403, corpo: "" }, envelope([]));

      const r = await gw.buscarGuiasParcelamento(CLIENTE, PEDIDO);

      expect(!r.ok && r.error).toBeInstanceOf(ForbiddenError);
      expect(http).toHaveBeenCalledTimes(3);
      expect(servico(http, 2)).toBe("OBTERPROCURACAO41");
    });

    it("falha sem nenhuma guia com autorização vigente, ou sem resposta dela, é indisponibilidade", async () => {
      for (const autorizacao of [
        envelope([{ dtexpiracao: "20991231" }]),
        { status: 500, corpo: "" },
      ]) {
        const { gw } = gateway(token, { status: 500, corpo: "" }, autorizacao);

        const r = await gw.buscarGuiasParcelamento(CLIENTE, PEDIDO);

        expect(!r.ok && r.error).toBeInstanceOf(ServicoExternoError);
      }
    });
  });

  it("reautentica uma vez quando o token expirou (401)", async () => {
    const { http, gw } = gateway(
      token,
      { status: 401, corpo: "" },
      token,
      envelope({ listaParcela: [{ parcela: 202601, valor: 1 }] }),
      envelope({ docArrecadacaoPdfB64: "x" }),
    );

    const r = await gw.buscarGuiasParcelamento(CLIENTE, PEDIDO);

    expect(r.ok && r.value).toHaveLength(1);
    expect(http).toHaveBeenCalledTimes(5);
  });

  it("procuração vigente devolve a maior data; vencida ou ausente, vigente:false", async () => {
    const { gw: com } = gateway(
      token,
      envelope([{ dtexpiracao: "20260101" }, { dtexpiracao: "20271231" }]),
    );
    expect(await com.consultarAutorizacao(CLIENTE)).toEqual({
      ok: true,
      value: { vigente: true, dataExpiracao: "2027-12-31" },
    });

    const { gw: vencida } = gateway(token, envelope([{ dtexpiracao: "20251231" }]));
    expect(await vencida.consultarAutorizacao(CLIENTE)).toEqual({
      ok: true,
      value: { vigente: false },
    });

    const { gw: ausente } = gateway(token, { status: 404, corpo: "" });
    expect(await ausente.consultarAutorizacao(CLIENTE)).toEqual({
      ok: true,
      value: { vigente: false },
    });
  });

  it("falhas viram ServicoExternoError sem lançar", async () => {
    const { gw: autenticacao } = gateway({ status: 403, corpo: "" });
    const { gw: rede } = new Array(1).fill(0).map(() => ({
      gw: new ObrigacoesFiscaisSerproGateway(
        CRED,
        jest.fn().mockRejectedValue(new Error("x")),
        AGORA,
      ),
    }))[0];
    const { gw: formato } = gateway(token, envelope({ inesperado: true }));

    for (const gw of [autenticacao, rede, formato]) {
      const r = await gw.buscarDas(CLIENTE);
      expect(!r.ok && r.error.code).toBe("EXTERNAL_SERVICE_ERROR");
    }
  });

  it("trial usa o token de demonstração direto: sem autenticar, sem certificado, sem jwt_token", async () => {
    const http = jest
      .fn()
      .mockResolvedValueOnce(envelope({ listaParcela: [{ parcela: 202601, valor: 1 }] }))
      .mockResolvedValueOnce(envelope({ docArrecadacaoPdfB64: "JVBERg==" }));
    const trial = new ObrigacoesFiscaisSerproGateway(
      { ...CRED, acesso: { tipo: "trial", token: "demo" } },
      http,
      AGORA,
    );

    const r = await trial.buscarGuiasParcelamento(CLIENTE, PEDIDO);

    expect(r.ok && r.value).toHaveLength(1);
    expect(http).toHaveBeenCalledTimes(2);
    expect(http.mock.calls[0][0].headers).toEqual({
      Authorization: "Bearer demo",
      "Content-Type": "application/json",
    });
    expect(http.mock.calls[0][0].pfx).toBeUndefined();
  });
});

describe("ObrigacoesFiscaisSerproGateway — DAS de um período", () => {
  const detalhamento = {
    periodoApuracao: "202509",
    numeroDocumento: "1",
    dataVencimento: "20251020",
    valores: { principal: 40, multa: 8, juros: 10.15, total: 58.15 },
  };
  const das = envelope([{ pdf: "JVBERg==", detalhamento }]);
  const SIMPLES = { regime: "simples_nacional" as const, periodo: "2025-09" };
  const MEI = { ...SIMPLES, regime: "mei" as const };
  const pedidoEnviado = (http: jest.Mock, n = 1) => {
    const { pedidoDados } = JSON.parse(http.mock.calls[n][0].corpo);
    return { ...pedidoDados, dados: JSON.parse(pedidoDados.dados) };
  };
  const aviso = (codigo: string, status = 200) => ({
    status,
    corpo: JSON.stringify({ mensagens: [{ codigo, texto: "TEXTO-DO-PROVEDOR" }], dados: "" }),
  });

  it.each([
    [SIMPLES, "PGDASD", "GERARDAS12"],
    [MEI, "PGMEI", "GERARDASPDF21"],
  ])(
    "$regime: envia só o período, sem data de consolidação, e lê multa e juros",
    async (pedido, sistema, servico) => {
      const { http, gw } = gateway(token, das);

      const r = await gw.buscarDas(CLIENTE, pedido);

      expect(r).toEqual({
        ok: true,
        value: {
          nomeArquivo: `das-${CLIENTE}-202509.pdf`,
          pdfBase64: "JVBERg==",
          competencia: "2025-09",
          valorCentavos: 5815,
          multaCentavos: 800,
          jurosCentavos: 1015,
          vencimento: "2025-10-20",
        },
      });
      expect(pedidoEnviado(http)).toMatchObject({ idSistema: sistema, idServico: servico });
      expect(pedidoEnviado(http).dados).toEqual({ periodoApuracao: "202509" });
    },
  );

  it("lê o detalhamento em lista, como no exemplo do MEI", async () => {
    const { gw } = gateway(token, envelope([{ pdf: "JVBERg==", detalhamento: [detalhamento] }]));

    const r = await gw.buscarDas(CLIENTE, MEI);

    expect(r.ok && r.value.vencimento).toBe("2025-10-20");
  });

  it.each([
    ["Aviso-PGMEI-MSG_23018", "ja_pago", MEI],
    ["Aviso-PGMEI-MSG_23019", "sem_debito", MEI],
    ["Aviso-PGMEI-MSG_23017", "abaixo_do_minimo", MEI],
    ["Aviso-PGMEI-MSG_A0009", "abaixo_do_minimo", MEI],
    ["EntradaIncorreta-PGMEI-MSG_23015", "declaracao_nao_transmitida", MEI],
    ["[EntradaIncorreta-PGDASD-MSG_ISN_070]", "sem_debito", SIMPLES],
    ["[EntradaIncorreta-PGDASD-MSG_ISN_066]", "abaixo_do_minimo", SIMPLES],
    ["[EntradaIncorreta-PGDASD-MSG_ISN_005]", "declaracao_nao_transmitida", SIMPLES],
    ["[EntradaIncorreta-PGDASD-MSG_ISN_027]", "declaracao_nao_transmitida", SIMPLES],
  ])("%s vira a recusa %s, sem consultar a procuração", async (codigo, recusa, pedido) => {
    for (const status of [200, 400]) {
      const { http, gw } = gateway(token, aviso(codigo, status));

      const r = await gw.buscarDas(CLIENTE, pedido);

      expect(!r.ok && r.error).toMatchObject({ code: "RECUSA_FISCAL", recusa });
      expect(http).toHaveBeenCalledTimes(2);
    }
  });

  it('lista vazia em dados ("[]") com código mapeado também é recusa', async () => {
    const { gw } = gateway(token, {
      status: 200,
      corpo: JSON.stringify({ mensagens: [{ codigo: "Aviso-PGMEI-MSG_23018" }], dados: "[]" }),
    });

    const r = await gw.buscarDas(CLIENTE, MEI);

    expect(!r.ok && r.error).toMatchObject({ code: "RECUSA_FISCAL", recusa: "ja_pago" });
  });

  it.each([
    ["dados vazio", { dados: "" }],
    ["envelope sem dados", {}],
  ])("%s sem código mapeado é falha do serviço", async (_caso, corpo) => {
    const { gw } = gateway(token, { status: 200, corpo: JSON.stringify(corpo) });

    const r = await gw.buscarDas(CLIENTE, MEI);

    expect(!r.ok && r.error).toBeInstanceOf(ServicoExternoError);
    expect(!r.ok && r.error.message).toBe("Serviço fiscal não devolveu dados.");
  });

  it("detalhamento com mais de um período falha, sem usar só o primeiro", async () => {
    const { gw } = gateway(
      token,
      envelope([{ pdf: "JVBERg==", detalhamento: [detalhamento, detalhamento] }]),
    );

    const r = await gw.buscarDas(CLIENTE, MEI);

    expect(!r.ok && r.error).toBeInstanceOf(ServicoExternoError);
  });

  it("a recusa registra só o código, sem CNPJ nem texto do provedor", async () => {
    const { gw } = gateway(token, aviso("Aviso-PGMEI-MSG_23018"));

    await gw.buscarDas(CLIENTE, MEI);

    expect(jest.mocked(console.warn).mock.calls).toEqual([["[serpro] recusa:", "ja_pago"]]);
    expect(console.error).not.toHaveBeenCalled();
  });

  it("aviso que acompanha um DAS não é recusa", async () => {
    const { gw } = gateway(token, {
      status: 200,
      corpo: JSON.stringify({
        mensagens: [{ codigo: "Aviso-PGMEI-MSG_A0009" }],
        dados: JSON.stringify([{ pdf: "JVBERg==", detalhamento }]),
      }),
    });

    expect((await gw.buscarDas(CLIENTE, MEI)).ok).toBe(true);
  });

  it("aceita dados como objeto, como na resposta de produção", async () => {
    const { gw } = gateway(token, envelopeObjeto([{ pdf: "JVBERg==", detalhamento }]));

    const r = await gw.buscarDas(CLIENTE, SIMPLES);

    expect(r).toEqual({
      ok: true,
      value: {
        nomeArquivo: `das-${CLIENTE}-202509.pdf`,
        pdfBase64: "JVBERg==",
        competencia: "2025-09",
        valorCentavos: 5815,
        multaCentavos: 800,
        jurosCentavos: 1015,
        vencimento: "2025-10-20",
      },
    });
  });

  it("aceita dados como objeto único, sem lista", async () => {
    const { gw } = gateway(token, envelopeObjeto({ pdf: "JVBERg==", detalhamento }));

    const r = await gw.buscarDas(CLIENTE, MEI);

    expect(r.ok && r.value.vencimento).toBe("2025-10-20");
  });

  it("DAS em objeto com valores em texto, pdfBase64 e detalhamento em lista", async () => {
    const { gw } = gateway(
      token,
      envelopeObjeto({
        pdfBase64: "JVBERg==",
        detalhamento: [
          {
            periodoApuracao: "202509",
            numeroDocumento: "1",
            dataVencimento: "20251020",
            valores: { total: "1.234,56", multa: "234,56" },
          },
        ],
      }),
    );

    const r = await gw.buscarDas(CLIENTE, SIMPLES);

    expect(r.ok && r.value.pdfBase64).toBe("JVBERg==");
    expect(r.ok && r.value.valorCentavos).toBe(123456);
    expect(r.ok && r.value.multaCentavos).toBe(23456);
    expect(r.ok && r.value.vencimento).toBe("2025-10-20");
  });

  it("DAS em objeto com vencimento dd/mm/aaaa", async () => {
    const { gw } = gateway(
      token,
      envelopeObjeto({
        pdf: "JVBERg==",
        detalhamento: {
          periodoApuracao: "202509",
          numeroDocumento: "1",
          dataVencimento: "20/10/2025",
          valores: { total: 1234.56 },
        },
      }),
    );

    const r = await gw.buscarDas(CLIENTE, SIMPLES);

    expect(r.ok && r.value.vencimento).toBe("2025-10-20");
  });

  it("DAS em objeto com detalhamento como texto escapado", async () => {
    const { gw } = gateway(
      token,
      envelopeObjeto([
        {
          pdf: "JVBERg==",
          detalhamento: JSON.stringify({
            periodoApuracao: "202509",
            numeroDocumento: "1",
            dataVencimento: "20251020",
            valores: { total: 1234.56 },
          }),
        },
      ]),
    );

    const r = await gw.buscarDas(CLIENTE, SIMPLES);

    expect(r.ok && r.value.vencimento).toBe("2025-10-20");
    expect(r.ok && r.value.valorCentavos).toBe(123456);
  });

  it.each([
    ["texto", envelope],
    ["objeto", envelopeObjeto],
  ])("lê o GERARDAS12 com detalhamentoDas, dados em %s", async (_formato, emEnvelope) => {
    const { gw } = gateway(
      token,
      emEnvelope([
        {
          pdf: "JVBERg==",
          cnpjCompleto: "00000000000100",
          detalhamentoDas: {
            periodoApuracao: "201801",
            numeroDocumento: "00000000000000000",
            dataVencimento: "20180220",
            dataLimiteAcolhimento: "20220831",
            valores: { principal: 40.0, multa: 8.0, juros: 10.15, total: 58.15 },
            observacao1: "",
            observacao2: "",
            observacao3: "",
            composicao: [
              {
                periodoApuracao: "201801",
                codigo: "1001",
                denominacao: "01/2018",
                valores: { principal: 2.2, multa: 0.44, juros: 0.56, total: 3.2 },
              },
            ],
          },
        },
      ]),
    );

    const r = await gw.buscarDas(CLIENTE, SIMPLES);

    expect(r.ok && r.value).toMatchObject({
      pdfBase64: "JVBERg==",
      valorCentavos: 5815,
      multaCentavos: 800,
      jurosCentavos: 1015,
      vencimento: "2018-02-20",
    });
  });

  it.each([
    ["sem o campo dados", {}],
    ["dados vazio", { dados: "" }],
    ["dados null", { dados: null }],
    ["lista vazia em texto", { dados: "[]" }],
    ["lista vazia", { dados: [] }],
  ])("200 com %s leva a mensagem do Serpro ao erro, sem documentos", async (_caso, parcial) => {
    const corpo = JSON.stringify({
      ...parcial,
      mensagens: [
        {
          codigo: "[Aviso-PGDASD-MSG_ISN_999]",
          texto: "DAS de 12.345.678/0001-95 já está pago.",
        },
      ],
    });
    const { gw } = gateway(token, { status: 200, corpo }, envelope([{ dtexpiracao: "20991231" }]));

    const r = await gw.buscarDas(CLIENTE, SIMPLES);

    expect(!r.ok && r.error.message).toBe(
      "Serviço fiscal não devolveu dados: [Aviso-PGDASD-MSG_ISN_999] DAS de *** já está pago.",
    );
    const registrado = jest.mocked(console.error).mock.calls.flat().join(" ");
    expect(registrado).toContain("já está pago");
    expect(registrado).not.toContain("12.345.678/0001-95");
  });

  it("403 do Emitir loga o sistema e o serviço", async () => {
    const { gw } = gateway(
      token,
      { status: 403, corpo: "" },
      envelope([{ dtexpiracao: "20991231" }]),
    );

    const r = await gw.buscarDas(CLIENTE, SIMPLES);

    expect(!r.ok && r.error.code).toBe("EXTERNAL_SERVICE_ERROR");
    const registrado = jest.mocked(console.error).mock.calls.flat().join(" ");
    expect(registrado).toContain("403 em PGDASD/GERARDAS12");
  });

  it("403 loga a mensagem do Serpro, sem os documentos que ela cita", async () => {
    const corpo = JSON.stringify({
      mensagens: [
        {
          codigo: "[AcessoNegado-ICGERENCIADOR-022]",
          texto: "O autor de número 12345678901 não tem procuração de 12.345.678/0001-95.",
        },
      ],
    });
    const { gw } = gateway(token, { status: 403, corpo }, envelope([{ dtexpiracao: "20991231" }]));

    await gw.buscarDas(CLIENTE, SIMPLES);

    const registrado = jest.mocked(console.error).mock.calls.flat().join(" ");
    expect(registrado).toContain("AcessoNegado-ICGERENCIADOR-022");
    expect(registrado).toContain("não tem procuração");
    expect(registrado).not.toContain("12345678901");
    expect(registrado).not.toContain("12.345.678/0001-95");
  });

  it("lista vazia como objeto ([]) com código mapeado é recusa", async () => {
    const { gw } = gateway(token, {
      status: 200,
      corpo: JSON.stringify({ mensagens: [{ codigo: "Aviso-PGMEI-MSG_23018" }], dados: [] }),
    });

    const r = await gw.buscarDas(CLIENTE, MEI);

    expect(!r.ok && r.error).toMatchObject({ code: "RECUSA_FISCAL", recusa: "ja_pago" });
  });

  it("Simples sem procuração é ForbiddenError", async () => {
    const { http, gw } = gateway(token, { status: 403, corpo: "" }, envelope([]));

    const r = await gw.buscarDas(CLIENTE, SIMPLES);

    expect(!r.ok && r.error).toBeInstanceOf(ForbiddenError);
    expect(pedidoEnviado(http, 2).idServico).toBe("OBTERPROCURACAO41");
  });

  it("MEI não consulta procuração: o PGMEI não a exige", async () => {
    const { http, gw } = gateway(token, { status: 500, corpo: "" });

    const r = await gw.buscarDas(CLIENTE, MEI);

    expect(!r.ok && r.error).toBeInstanceOf(ServicoExternoError);
    expect(http).toHaveBeenCalledTimes(2);
  });

  it("limite de parcelas (ER_N015) é recusa, sem consultar a procuração", async () => {
    const { http, gw } = gateway(token, aviso("[EntradaIncorreta-PARCSN-ER_N015]", 400));

    const r = await gw.buscarGuiasParcelamento(CLIENTE, PEDIDO);

    expect(!r.ok && r.error).toMatchObject({ recusa: "limite_de_parcelas" });
    expect(http).toHaveBeenCalledTimes(2);
  });
});

describe("ObrigacoesFiscaisSerproGateway — causa da falha no log", () => {
  it("resposta fora do contrato loga só caminho e código, sem o dado recebido", async () => {
    const { gw } = gateway(token, envelope([{ pdf: "SEGREDO-PDF", detalhamento: {} }]));

    const r = await gw.buscarDas(CLIENTE);

    expect(!r.ok && r.error).toBeInstanceOf(ServicoExternoError);
    const registrado = jest.mocked(console.error).mock.calls.flat().join(" ");
    expect(registrado).toContain("[serpro] falha:");
    expect(registrado).toContain("invalid_union");
    expect(registrado).not.toContain("SEGREDO-PDF");
  });

  it("falha de união expande os ramos no log, sem vazar valores", async () => {
    const { gw } = gateway(
      token,
      envelope({
        pdf: "JVBERg==",
        detalhamento: { dataVencimento: "20260120", valores: { total: true } },
      }),
    );

    const r = await gw.buscarDas(CLIENTE);

    expect(!r.ok && r.error).toBeInstanceOf(ServicoExternoError);
    const registrado = jest.mocked(console.error).mock.calls.flat().join(" ");
    expect(registrado).toContain("invalid_union");
    expect(registrado).toContain("total");
    expect(registrado).not.toContain("JVBERg==");
  });
});

describe("ObrigacoesFiscaisSerproGateway — procurador CPF (AutenticaProcurador)", () => {
  const PROCURADOR = {
    cpf: "12345678901",
    nome: "Teste Procurador",
    nomeContratante: "EMPRESA TESTE LTDA",
    certificadoP12: CERTIFICADO_TESTE.pfx,
    certificadoSenha: "senha-teste",
  };
  const CRED_COM_PROCURADOR = {
    ...CRED,
    procurador: PROCURADOR,
  };
  const tokenProcurador = (expiracao: string) =>
    envelope({ autenticar_procurador_token: "token-procurador", data_hora_expiracao: expiracao });
  const dasSimples = envelope([
    {
      pdf: "JVBERg==",
      detalhamento: {
        periodoApuracao: "202512",
        numeroDocumento: "1",
        dataVencimento: "20260120",
        valores: { total: 1234.56 },
      },
    },
  ]);

  function comProcurador(...respostas: RespostaDeTeste[]) {
    const http = httpDeTeste(...respostas);
    const gw = new ObrigacoesFiscaisSerproGateway(CRED_COM_PROCURADOR, http, AGORA);
    return { http, gw };
  }

  const corpoDe = (http: jest.Mock, n: number) => JSON.parse(http.mock.calls[n][0].corpo);

  it("envia o termo assinado ao Apoiar e usa o token do procurador nas chamadas", async () => {
    const { http, gw } = comProcurador(token, tokenProcurador("2026-01-16T00:00:00"), dasSimples);

    const r = await gw.buscarDas(CLIENTE);

    expect(r.ok).toBe(true);
    expect(http.mock.calls[1][0].url).toBe("https://api.test/v1/Apoiar");
    const pedidoApoiar = corpoDe(http, 1);
    expect(pedidoApoiar.pedidoDados).toMatchObject({
      idSistema: "AUTENTICAPROCURADOR",
      idServico: "ENVIOXMLASSINADO81",
    });
    expect(pedidoApoiar.autorPedidoDados).toEqual({ numero: "12345678901", tipo: 1 });
    const xmlEnviado = Buffer.from(
      JSON.parse(pedidoApoiar.pedidoDados.dados).xml,
      "base64",
    ).toString("utf8");
    expect(xmlEnviado).toContain("<termoDeAutorizacao>");
    expect(xmlEnviado).toContain('dataAssinatura data="20260115"');
    expect(xmlEnviado).toContain("<Signature");
    expect(corpoDe(http, 2).autorPedidoDados).toEqual({
      numero: "12345678901",
      tipo: 1,
    });
    expect(corpoDe(http, 2).contratante).toEqual({ numero: "11222333000181", tipo: 2 });
    expect(http.mock.calls[2][0].headers).toMatchObject({
      autenticar_procurador_token: "token-procurador",
    });
  });

  it("reusa o token do procurador na segunda chamada, sem reenviar o termo", async () => {
    const { http, gw } = comProcurador(
      token,
      tokenProcurador("2026-01-16T00:00:00"),
      dasSimples,
      dasSimples,
    );

    await gw.buscarDas(CLIENTE);
    await gw.buscarDas(CLIENTE);

    const urls = http.mock.calls.map((c) => c[0].url as string);
    expect(urls.filter((u) => u.endsWith("/Apoiar"))).toHaveLength(1);
    expect(urls.filter((u) => u.endsWith("/Emitir"))).toHaveLength(2);
  });

  it("resposta 200 sem data_hora_expiracao usa o fallback e reutiliza o token", async () => {
    const { http, gw } = comProcurador(
      token,
      envelope({ autenticar_procurador_token: "token-procurador" }),
      dasSimples,
      dasSimples,
    );

    await gw.buscarDas(CLIENTE);
    const r = await gw.buscarDas(CLIENTE);

    expect(r.ok).toBe(true);
    const urls = http.mock.calls.map((c) => c[0].url as string);
    expect(urls.filter((u) => u.endsWith("/Apoiar"))).toHaveLength(1);
  });

  it("resposta 200 com data_hora_expiracao null usa o fallback e reutiliza o token", async () => {
    const { http, gw } = comProcurador(
      token,
      envelope({ autenticar_procurador_token: "token-procurador", data_hora_expiracao: null }),
      dasSimples,
      dasSimples,
    );

    await gw.buscarDas(CLIENTE);
    const r = await gw.buscarDas(CLIENTE);

    expect(r.ok).toBe(true);
    const urls = http.mock.calls.map((c) => c[0].url as string);
    expect(urls.filter((u) => u.endsWith("/Apoiar"))).toHaveLength(1);
  });

  it("expiração com fuso Z já vencida é respeitada e regenera o token", async () => {
    const { http, gw } = comProcurador(
      token,
      tokenProcurador("2026-01-15T14:00:00Z"),
      dasSimples,
      tokenProcurador("2026-01-16T00:00:00"),
      dasSimples,
    );

    await gw.buscarDas(CLIENTE);
    const r = await gw.buscarDas(CLIENTE);

    expect(r.ok).toBe(true);
    const urls = http.mock.calls.map((c) => c[0].url as string);
    expect(urls.filter((u) => u.endsWith("/Apoiar"))).toHaveLength(2);
  });

  it("chamadas paralelas compartilham o envio único do termo", async () => {
    const http = jest
      .fn<ReturnType<TransporteHttp>, [RequisicaoHttp]>()
      .mockImplementation(async (req) => {
        if (req.url === CRED_COM_PROCURADOR.urlAutenticacao) return token;
        if (req.url.endsWith("/Apoiar")) {
          await new Promise((resolve) => setTimeout(resolve, 30));
          return tokenProcurador("2026-01-16T00:00:00");
        }
        return dasSimples;
      });
    const gw = new ObrigacoesFiscaisSerproGateway(CRED_COM_PROCURADOR, http, AGORA);

    const [a, b] = await Promise.all([gw.buscarDas(CLIENTE), gw.buscarDas(CLIENTE)]);

    expect(a.ok && b.ok).toBe(true);
    expect(http.mock.calls.filter((c) => c[0].url.endsWith("/Apoiar"))).toHaveLength(1);
  });

  it("token do procurador expirado gera um novo envio do termo", async () => {
    const { http, gw } = comProcurador(
      token,
      tokenProcurador("2026-01-15T00:00:00"),
      dasSimples,
      tokenProcurador("2026-01-16T00:00:00"),
      dasSimples,
    );

    await gw.buscarDas(CLIENTE);
    const r = await gw.buscarDas(CLIENTE);

    expect(r.ok).toBe(true);
    const urls = http.mock.calls.map((c) => c[0].url as string);
    expect(urls.filter((u) => u.endsWith("/Apoiar"))).toHaveLength(2);
  });

  const UUID_DO_ETAG = "ab87df0b-6d08-3d78-13d2-d474b90b05f3";
  const respostaEmCache = (etag: string) => ({
    status: 304,
    corpo: "",
    headers: { etag, expires: "Fri, 16 Jan 2026 03:00:00 GMT" },
  });

  it.each([
    ["como na doc", `"autenticar_procurador_token:${UUID_DO_ETAG}"`],
    ["fraco (W/)", `W/"autenticar_procurador_token:${UUID_DO_ETAG}"`],
    ["com aspas escapadas", `"\\"autenticar_procurador_token:${UUID_DO_ETAG}\\""`],
    ["com o token entre aspas", `autenticar_procurador_token:"${UUID_DO_ETAG}"`],
    ["com sufixo de compressão", `"autenticar_procurador_token:${UUID_DO_ETAG}-gzip"`],
    ["fraco e com sufixo", `W/"autenticar_procurador_token:${UUID_DO_ETAG}--gzip"`],
  ])("304 no envio do termo extrai o token do etag %s", async (_caso, etag) => {
    const { http, gw } = comProcurador(token, respostaEmCache(etag), dasSimples);

    const r = await gw.buscarDas(CLIENTE);

    expect(r.ok).toBe(true);
    expect(http.mock.calls[2][0].headers.autenticar_procurador_token).toBe(UUID_DO_ETAG);
  });

  it("304 com etag sem token não chama o serviço e loga o formato, sem o valor", async () => {
    const { http, gw } = comProcurador(token, respostaEmCache('"segredo:Zz9"'), dasSimples);

    const r = await gw.buscarDas(CLIENTE);

    expect(r.ok).toBe(false);
    expect(http.mock.calls.some(([req]) => req.url.endsWith("/Emitir"))).toBe(false);
    const registrado = jest.mocked(console.error).mock.calls.flat().join(" ");
    expect(registrado).toContain('"xxxxxxx:xxx"');
    expect(registrado).not.toContain("Zz9");
  });

  it("consulta de autorização usa o CPF do procurador como outorgado", async () => {
    const { http, gw } = comProcurador(
      token,
      tokenProcurador("2026-01-16T00:00:00"),
      envelope([{ dtexpiracao: "20991231" }]),
    );

    const r = await gw.consultarAutorizacao(CLIENTE);

    expect(r).toEqual({ ok: true, value: { vigente: true, dataExpiracao: "2099-12-31" } });
    expect(JSON.parse(corpoDe(http, 2).pedidoDados.dados)).toMatchObject({
      outorgante: CLIENTE,
      tipoOutorgante: "2",
      outorgado: "12345678901",
      tipoOutorgado: "1",
    });
  });

  it("consulta de autorização usa o procurador como autor, com jwt e token, sem x-api-key", async () => {
    const { http, gw } = comProcurador(
      token,
      tokenProcurador("2026-01-16T00:00:00"),
      envelope([{ dtexpiracao: "20991231" }]),
    );

    const r = await gw.consultarAutorizacao(CLIENTE);

    expect(r.ok && r.value.vigente).toBe(true);
    const urls = http.mock.calls.map((c) => c[0].url as string);
    expect(urls.some((u) => u.endsWith("/Apoiar"))).toBe(true);
    expect(http.mock.calls[2][0].headers).toMatchObject({
      jwt_token: "j",
      autenticar_procurador_token: "token-procurador",
    });
    for (const [requisicao] of http.mock.calls) {
      expect(requisicao.headers).not.toHaveProperty("x-api-key");
    }
    expect(corpoDe(http, 2).autorPedidoDados).toEqual({ numero: "12345678901", tipo: 1 });
    expect(JSON.parse(corpoDe(http, 2).pedidoDados.dados)).toMatchObject({
      outorgado: "12345678901",
      tipoOutorgado: "1",
    });
  });

  it("consulta aceita expiração da procuração em ISO", async () => {
    const { gw } = comProcurador(
      token,
      tokenProcurador("2026-01-16T00:00:00"),
      envelope([{ dtexpiracao: "2027-12-31" }]),
    );

    const r = await gw.consultarAutorizacao(CLIENTE);

    expect(r).toEqual({ ok: true, value: { vigente: true, dataExpiracao: "2027-12-31" } });
  });

  it("expiração inválida do token volta para a meia-noite seguinte, sem reenviar o termo", async () => {
    const { http, gw } = comProcurador(token, tokenProcurador("invalida"), dasSimples, dasSimples);

    await gw.buscarDas(CLIENTE);
    const r = await gw.buscarDas(CLIENTE);

    expect(r.ok).toBe(true);
    const urls = http.mock.calls.map((c) => c[0].url as string);
    expect(urls.filter((u) => u.endsWith("/Apoiar"))).toHaveLength(1);
  });

  it("DAS MEI dispensa o procurador: sem Apoiar, autor escritório e sem header", async () => {
    const { http, gw } = comProcurador(token, dasSimples);

    const r = await gw.buscarDas(CLIENTE, { regime: "mei", periodo: "2025-12" });

    expect(r.ok).toBe(true);
    const urls = http.mock.calls.map((c) => c[0].url as string);
    expect(urls.some((u) => u.endsWith("/Apoiar"))).toBe(false);
    expect(http.mock.calls[1][0].headers).not.toHaveProperty("autenticar_procurador_token");
    expect(corpoDe(http, 1).autorPedidoDados).toEqual({ numero: "11222333000181", tipo: 2 });
  });

  it("token do procurador vazio no retorno do Apoiar falha sem chamar o serviço fiscal", async () => {
    const { http, gw } = comProcurador(
      token,
      envelope({ autenticar_procurador_token: "", data_hora_expiracao: "2026-01-16T00:00:00" }),
    );

    const r = await gw.buscarDas(CLIENTE);

    expect(!r.ok && r.error.code).toBe("EXTERNAL_SERVICE_ERROR");
    expect(http).toHaveBeenCalledTimes(2);
  });

  it("erro do Apoiar é indisponibilidade do token, não recusa fiscal", async () => {
    const { gw } = comProcurador(token, {
      status: 500,
      corpo: JSON.stringify({ mensagens: [{ codigo: "[Aviso-PGDASD-MSG_23018]" }] }),
    });

    const r = await gw.buscarDas(CLIENTE);

    expect(!r.ok && r.error.code).toBe("EXTERNAL_SERVICE_ERROR");
  });

  it("certificado do procurador inválido falha sem consultar a autorização", async () => {
    const http = httpDeTeste(token);
    const gw = new ObrigacoesFiscaisSerproGateway(
      {
        ...CRED_COM_PROCURADOR,
        procurador: { ...PROCURADOR, certificadoSenha: "errada" },
      },
      http,
      AGORA,
    );

    const r = await gw.buscarGuiasParcelamento(CLIENTE, PEDIDO);

    expect(!r.ok && r.error.code).toBe("EXTERNAL_SERVICE_ERROR");
    expect(http).toHaveBeenCalledTimes(1);
    expect(http.mock.calls[0][0].url).toBe(CRED.urlAutenticacao);
  });

  it("certificado do procurador vencido falha sem chamar o Apoiar nem consultar a autorização", async () => {
    const vencido = certificadoDeTeste({
      notBefore: new Date("2025-01-01T00:00:00Z"),
      notAfter: new Date("2026-01-01T00:00:00Z"),
    });
    const http = httpDeTeste(token, tokenProcurador("2026-01-16T00:00:00"), dasSimples);
    const gw = new ObrigacoesFiscaisSerproGateway(
      {
        ...CRED_COM_PROCURADOR,
        procurador: { ...PROCURADOR, certificadoP12: vencido.pfx },
      },
      http,
      AGORA,
    );

    const r = await gw.buscarDas(CLIENTE, { regime: "simples_nacional" });

    expect(!r.ok && r.error.code).toBe("EXTERNAL_SERVICE_ERROR");
    expect(http).toHaveBeenCalledTimes(1);
    expect(http.mock.calls[0][0].url).toBe(CRED.urlAutenticacao);
  });

  it("autenticação OAuth concorrente compartilha um único POST mTLS", async () => {
    const http = jest
      .fn<ReturnType<TransporteHttp>, [RequisicaoHttp]>()
      .mockImplementation(async (req) => {
        if (req.url === CRED.urlAutenticacao) {
          await new Promise((resolve) => setTimeout(resolve, 30));
          return token;
        }
        return dasSimples;
      });
    const gw = new ObrigacoesFiscaisSerproGateway(CRED, http, AGORA);

    const [a, b] = await Promise.all([gw.buscarDas(CLIENTE), gw.buscarDas(CLIENTE)]);

    expect(a.ok && b.ok).toBe(true);
    expect(http.mock.calls.filter((c) => c[0].url === CRED.urlAutenticacao)).toHaveLength(1);
  });

  it("sem procurador configurado, mantém o autor escritório e nenhum header extra", async () => {
    const { http, gw } = gateway(token, dasSimples);

    await gw.buscarDas(CLIENTE);

    expect(http.mock.calls[1][0].headers).not.toHaveProperty("autenticar_procurador_token");
    expect(corpoDe(http, 1).autorPedidoDados).toEqual({
      numero: "11222333000181",
      tipo: 2,
    });
  });
});

describe("ObrigacoesFiscaisSerproGateway — assinatura do termo", () => {
  const termo = (hoje = "20260115") =>
    montarTermoDeAutorizacao({
      cnpjContratante: "11222333000181",
      nomeContratante: "EMPRESA TESTE LTDA",
      cpfProcurador: "12345678901",
      nomeProcurador: "Teste Procurador",
      hoje,
    });

  it("monta o termo com datas e escapa o nome do contratante", () => {
    const xml = montarTermoDeAutorizacao({
      cnpjContratante: "11222333000181",
      nomeContratante: "A & B LTDA",
      cpfProcurador: "12345678901",
      nomeProcurador: "Teste Procurador",
      hoje: "20280229",
    });

    expect(xml).toContain('dataAssinatura data="20280229"');
    expect(xml).toContain('vigencia data="20290228"');
    expect(xml).toContain('nome="A &amp; B LTDA"');
    expect(xml).toContain(
      'assinadoPor nome="Teste Procurador" numero="12345678901" papel="autor pedido de dados" tipo="PF"',
    );
  });

  it("assina no padrão enveloped/RSA-SHA256 e a assinatura verifica", () => {
    const { pfx, certificadoPem } = CERTIFICADO_TESTE;
    const xml = termo();

    const assinado = assinarTermoDeAutorizacao(
      xml,
      {
        certificadoP12: pfx,
        certificadoSenha: "senha-teste",
      },
      AGORA(),
    );

    expect(assinado).toContain("<Signature");
    expect(assinado).toContain("X509Certificate");
    const verificador = new SignedXml({ publicCert: certificadoPem });
    verificador.loadSignature(assinado.match(/<Signature[\s\S]*<\/Signature>/)![0]);
    expect(verificador.checkSignature(xml)).toBe(true);
  });

  it("senha errada do p12 vira erro tratado, sem vazar o erro do forge", () => {
    const { pfx } = CERTIFICADO_TESTE;

    expect(() =>
      assinarTermoDeAutorizacao(
        termo(),
        {
          certificadoP12: pfx,
          certificadoSenha: "errada",
        },
        AGORA(),
      ),
    ).toThrow("não pôde ser lido");
  });
});
