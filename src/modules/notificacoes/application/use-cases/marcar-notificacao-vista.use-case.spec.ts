import type { NotificacaoRepository } from "@/modules/notificacoes/application/ports/out/notificacao.repository";
import type { SessaoPort } from "@/modules/notificacoes/application/ports/out/sessao.provider";
import { ok } from "@/shared/kernel/result";

import { MarcarNotificacaoVista } from "./marcar-notificacao-vista.use-case";

function gatewayFalso() {
  const marcarVista = jest.fn<
    ReturnType<NotificacaoRepository["marcarVista"]>,
    Parameters<NotificacaoRepository["marcarVista"]>
  >(async () => ok(undefined));
  const gateway: NotificacaoRepository = {
    listar: async () => ok([]),
    contarNaoVistas: async () => ok(0),
    marcarVista,
  };
  return { gateway, marcarVista };
}

describe("MarcarNotificacaoVista (#142)", () => {
  it("exige sessão", async () => {
    const semSessao: SessaoPort = { usuarioAtual: async () => null };
    const { gateway, marcarVista } = gatewayFalso();

    const resultado = await new MarcarNotificacaoVista(semSessao, gateway).execute("a1");

    expect(resultado.ok).toBe(false);
    expect(marcarVista).not.toHaveBeenCalled();
  });

  it("marca a notificação pelo gateway", async () => {
    const comSessao: SessaoPort = {
      usuarioAtual: async () => ({ id: "u1", papel: "funcionario", setor: "simples_nacional" }),
    };
    const { gateway, marcarVista } = gatewayFalso();

    const resultado = await new MarcarNotificacaoVista(comSessao, gateway).execute("a1");

    expect(resultado.ok).toBe(true);
    expect(marcarVista).toHaveBeenCalledWith("a1");
  });
});
