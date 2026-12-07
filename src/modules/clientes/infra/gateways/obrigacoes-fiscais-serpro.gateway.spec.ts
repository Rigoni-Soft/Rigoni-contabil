import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ServicoExternoError } from "@/shared/errors/servico-externo.error";

import {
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

function gateway(...respostas: { status: number; corpo: string }[]) {
  const http = jest.fn<ReturnType<TransporteHttp>, [RequisicaoHttp]>();
  respostas.forEach((r) => http.mockResolvedValueOnce(r));
  return { http, gw: new ObrigacoesFiscaisSerproGateway(CRED, http, AGORA) };
}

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
});
