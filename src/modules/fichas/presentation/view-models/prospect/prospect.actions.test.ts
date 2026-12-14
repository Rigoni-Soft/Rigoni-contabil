import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { err, ok } from "@/shared/kernel/result";

import {
  abrirLinkDoProspectAction,
  anexarPeloLinkAction,
  buscarAtividadePeloLinkAction,
  preencherPeloLinkAction,
} from "./prospect.actions";

const TOKEN = "a".repeat(43);

const executar = {
  abrir: jest.fn(),
  preencher: jest.fn(),
  anexar: jest.fn(),
  buscar: jest.fn(),
};

jest.mock("@/main/fichas-publica.factory", () => ({
  makeAbrirLinkDoProspect: () => ({ execute: executar.abrir }),
  makePreencherPeloLink: () => ({ execute: executar.preencher }),
  makeAnexarPeloLink: () => ({ execute: executar.anexar }),
  makeBuscarAtividadeDoProspect: () => ({ execute: executar.buscar }),
}));

beforeEach(() => Object.values(executar).forEach((mock) => mock.mockReset()));

const recusado = (resultado: { ok: boolean; error?: { code: string } }) =>
  !resultado.ok && resultado.error?.code;

describe("prospect.actions (integração)", () => {
  it("abrir e buscar entregam o token e o termo ao caso de uso", async () => {
    executar.abrir.mockResolvedValue(ok({ situacao: "indisponivel" }));
    executar.buscar.mockResolvedValue(ok([]));

    await abrirLinkDoProspectAction({ token: TOKEN });
    await buscarAtividadePeloLinkAction({ token: TOKEN, termo: "pão" });

    expect(executar.abrir).toHaveBeenCalledWith(TOKEN);
    expect(executar.buscar).toHaveBeenCalledWith({ token: TOKEN, termo: "pão" });
  });

  it("preencher traduz a recusa e não deixa passar o Regime", async () => {
    executar.preencher.mockResolvedValue(err(new ForbiddenError("Não.")));

    const recusa = await preencherPeloLinkAction({ token: TOKEN, acao: "enviar" });
    const comRegime = await preencherPeloLinkAction({
      token: TOKEN,
      acao: "salvar_passo",
      passo: "empresa",
      dados: { regime: "mei" },
    });

    expect(recusado(recusa)).toBe("FORBIDDEN");
    expect(recusado(comRegime)).toBe("VALIDATION_ERROR");
    expect(executar.preencher).toHaveBeenCalledTimes(1);
  });

  it("anexar entrega o arquivo do formulário", async () => {
    executar.anexar.mockResolvedValue(ok(undefined));
    const formulario = new FormData();
    formulario.set("token", TOKEN);
    formulario.set("categoria", "cnh");
    formulario.set("arquivo", new File(["x"], "cnh.pdf", { type: "application/pdf" }));

    const anexado = await anexarPeloLinkAction(formulario);

    expect(anexado).toEqual({ ok: true, data: null });
    expect(executar.anexar.mock.calls[0]![0]).toMatchObject({ token: TOKEN, categoria: "cnh" });
  });

  it.each([
    ["abrir", abrirLinkDoProspectAction, executar.abrir],
    ["preencher", preencherPeloLinkAction, executar.preencher],
    ["buscar", buscarAtividadePeloLinkAction, executar.buscar],
  ])("%s recusa token fora do formato sem chamar o caso de uso", async (_nome, action, caso) => {
    expect(recusado(await action({ token: "curto", acao: "enviar", termo: "x" }))).toBe(
      "VALIDATION_ERROR",
    );
    expect(caso).not.toHaveBeenCalled();
  });
});
