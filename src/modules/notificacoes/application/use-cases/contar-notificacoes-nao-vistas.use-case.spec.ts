import type { NotificacaoRepository } from "@/modules/notificacoes/application/ports/out/notificacao.repository";
import type { SessaoPort } from "@/modules/notificacoes/application/ports/out/sessao.provider";
import { ok } from "@/shared/kernel/result";

import { ContarNotificacoesNaoVistas } from "./contar-notificacoes-nao-vistas.use-case";

const gateway: NotificacaoRepository = {
  listar: async () => ok([]),
  contarNaoVistas: async () => ok(4),
  marcarVista: async () => ok(undefined),
};

describe("ContarNotificacoesNaoVistas (#142)", () => {
  it("exige sessão", async () => {
    const semSessao: SessaoPort = { usuarioAtual: async () => null };

    const resultado = await new ContarNotificacoesNaoVistas(semSessao, gateway).execute();

    expect(resultado.ok).toBe(false);
  });

  it("devolve a contagem do gateway", async () => {
    const comSessao: SessaoPort = {
      usuarioAtual: async () => ({ id: "u1", papel: "funcionario", setor: "simples_nacional" }),
    };

    const resultado = await new ContarNotificacoesNaoVistas(comSessao, gateway).execute();

    expect(resultado).toEqual({ ok: true, value: 4 });
  });
});
