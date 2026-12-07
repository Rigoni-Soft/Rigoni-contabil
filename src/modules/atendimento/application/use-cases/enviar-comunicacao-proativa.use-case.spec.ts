import type { ComunicacaoProativa } from "@/modules/atendimento/application/mensagens/comunicacao-proativa";
import { EnvioMensagemFalsoGateway } from "@/modules/atendimento/infra/gateways/envio-mensagem-falso.gateway";
import { ServicoExternoError } from "@/shared/errors/servico-externo.error";
import { err, ok } from "@/shared/kernel/result";

import { EnviarComunicacaoProativa } from "./enviar-comunicacao-proativa.use-case";

const telefone = "5511912345678";
const agora = new Date("2026-10-05T12:00:00Z");
const horasAtras = (h: number) => new Date(agora.getTime() - h * 3_600_000);
const guia = { url: "https://storage.test/guia.pdf", nomeArquivo: "guia.pdf" };

const lembrete: ComunicacaoProativa = {
  tipo: "lembrete_documento_obrigatorio",
  setor: "simples_nacional",
  contato: "Ângela",
  empresa: "3A Construções e Reformas LTDA",
};
const das: ComunicacaoProativa = {
  tipo: "envio_guia_das",
  setor: "simples_nacional",
  contato: "Ângela",
  empresa: "3A",
  competencia: "09/2026",
  vencimento: "20/10/2026",
  guia,
};
const parcelamento: ComunicacaoProativa = {
  tipo: "envio_guia_parcelamento",
  setor: "tributario",
  contato: "Ângela",
  empresa: "3A",
  parcela: "parcela 4/12 — 09/2026",
  guia,
};

let envio: EnvioMensagemFalsoGateway;
beforeEach(() => {
  jest.spyOn(console, "info").mockImplementation(() => undefined);
  envio = new EnvioMensagemFalsoGateway();
});

const enviar = (comunicacao: ComunicacaoProativa, ultima: Date | null) =>
  new EnviarComunicacaoProativa(envio).execute({
    telefone,
    comunicacao,
    ultimaMensagemDoContatoEm: ultima,
    agora,
  });

describe("EnviarComunicacaoProativa", () => {
  it.each([
    ["sem mensagem do contato", null],
    ["24h exatas", horasAtras(24)],
    ["mais de 24h", horasAtras(30)],
  ])("janela fechada (%s): usa o template, nunca mensagem livre", async (_, ultima) => {
    expect((await enviar(lembrete, ultima)).ok).toBe(true);
    expect(envio.templatesEnviados).toHaveLength(1);
    expect(envio.enviadas).toHaveLength(0);
  });

  it("janela aberta: usa o formato próprio, nunca o template", async () => {
    expect((await enviar(lembrete, horasAtras(23))).ok).toBe(true);
    expect(envio.templatesEnviados).toHaveLength(0);
    expect(envio.enviadas).toHaveLength(1);
    expect(envio.enviadas[0].texto).toContain("3A Construções e Reformas LTDA");
  });

  it("janela aberta com guia: texto e depois o documento", async () => {
    await enviar(das, horasAtras(1));
    expect(envio.enviadas).toHaveLength(1);
    expect(envio.documentosEnviados).toEqual([{ telefone, ...guia }]);
    expect(envio.templatesEnviados).toHaveLength(0);
  });

  it("lembrete_documento_obrigatorio: nome, idioma e variáveis {{1}} contato e {{2}} empresa", async () => {
    await enviar(lembrete, null);
    expect(envio.templatesEnviados[0]).toEqual({
      telefone,
      nome: "lembrete_documento_obrigatorio",
      idioma: "pt_BR",
      variaveis: ["Ângela", "3A Construções e Reformas LTDA", "Simples Nacional"],
    });
  });

  it("envio_guia_das: variáveis contato, empresa, competência, vencimento e PDF no cabeçalho", async () => {
    await enviar(das, null);
    expect(envio.templatesEnviados[0]).toEqual({
      telefone,
      nome: "envio_guia_das",
      idioma: "pt_BR",
      variaveis: ["Ângela", "3A", "09/2026", "20/10/2026", "Simples Nacional"],
      documento: guia,
    });
    expect(envio.requisicoes[0]).toMatchObject({
      type: "template",
      template: {
        name: "envio_guia_das",
        language: { code: "pt_BR" },
        components: [
          { type: "header", parameters: [{ type: "document" }] },
          {
            type: "body",
            parameters: [
              { text: "Ângela" },
              { text: "3A" },
              { text: "09/2026" },
              { text: "20/10/2026" },
              { text: "Simples Nacional" },
            ],
          },
        ],
      },
    });
  });

  it("envio_guia_parcelamento: variáveis contato, empresa, parcela e PDF no cabeçalho", async () => {
    await enviar(parcelamento, null);
    expect(envio.templatesEnviados[0]).toEqual({
      telefone,
      nome: "envio_guia_parcelamento",
      idioma: "pt_BR",
      variaveis: ["Ângela", "3A", "parcela 4/12 — 09/2026", "Tributário"],
      documento: guia,
    });
  });

  it("propaga a falha do envio sem enviar o documento", async () => {
    envio = new EnvioMensagemFalsoGateway({ [telefone]: 133010 });
    const r = await enviar(das, horasAtras(1));
    expect(r.ok).toBe(false);
    expect(envio.documentosEnviados).toHaveLength(0);
  });

  it("com retentativas, repete só o documento que falhou e não reenvia o texto", async () => {
    const enviar = jest.fn(async () => ok(undefined));
    const enviarDocumento = jest
      .fn()
      .mockResolvedValueOnce(err(new ServicoExternoError("503")))
      .mockResolvedValueOnce(ok(undefined));
    const proativa = new EnviarComunicacaoProativa(
      {
        enviar,
        enviarDocumento,
        enviarTemplate: jest.fn(),
        enviarAnexo: jest.fn(),
        reagir: jest.fn(),
      },
      3,
      0,
    );

    const r = await proativa.execute({
      telefone,
      comunicacao: das,
      ultimaMensagemDoContatoEm: horasAtras(1),
      agora,
    });

    expect(r.ok).toBe(true);
    expect(enviar).toHaveBeenCalledTimes(1);
    expect(enviarDocumento).toHaveBeenCalledTimes(2);
  });
});
