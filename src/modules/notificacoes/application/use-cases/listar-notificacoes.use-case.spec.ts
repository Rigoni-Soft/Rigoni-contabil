import type { NotificacaoCrua } from "@/modules/notificacoes/application/dtos/notificacao.dto";
import type { NotificacaoRepository } from "@/modules/notificacoes/application/ports/out/notificacao.repository";
import type { SessaoPort } from "@/modules/notificacoes/application/ports/out/sessao.provider";
import type { FonteDeNotificacaoPort } from "@/shared/kernel/notificacoes";
import { ok } from "@/shared/kernel/result";

import { ListarNotificacoes } from "./listar-notificacoes.use-case";

const comSessao: SessaoPort = {
  usuarioAtual: async () => ({ id: "u1", papel: "lider_setor", setor: "simples_nacional" }),
};
const semSessao: SessaoPort = { usuarioAtual: async () => null };

const fonteDoCliente: FonteDeNotificacaoPort = {
  tipos: ["novo_cliente"],
  apresentar: (notificacao, ator) => ({
    titulo: `Novo cliente (${ator.setor})`,
    href: `/clientes/${notificacao.clienteId}`,
  }),
};

function crua(n: number, parcial: Partial<NotificacaoCrua> = {}): NotificacaoCrua {
  return {
    id: `a${n}`,
    tipo: "novo_cliente",
    clienteId: "c1",
    fichaId: null,
    alteracaoId: null,
    alteracaoNumero: null,
    mensagem: null,
    regime: null,
    setor: null,
    dados: null,
    criadoEm: `2026-02-01T10:${String(n).padStart(2, "0")}:00+00:00`,
    vistoEm: null,
    ...parcial,
  };
}

function repositorioCom(notificacoes: NotificacaoCrua[]) {
  const listar = jest.fn<
    ReturnType<NotificacaoRepository["listar"]>,
    Parameters<NotificacaoRepository["listar"]>
  >(async () => ok(notificacoes));
  const repositorio: NotificacaoRepository = {
    listar,
    contarNaoVistas: async () => ok(0),
    marcarVista: async () => ok(undefined),
  };
  return { repositorio, listar };
}

const montar = (sessao: SessaoPort, repositorio: NotificacaoRepository) =>
  new ListarNotificacoes(sessao, repositorio, [fonteDoCliente]);

describe("ListarNotificacoes", () => {
  it("exige sessão", async () => {
    const { repositorio, listar } = repositorioCom([]);

    const resultado = await montar(semSessao, repositorio).execute(null);

    expect(resultado.ok).toBe(false);
    expect(listar).not.toHaveBeenCalled();
  });

  it("pede 31 ao repositório e, com sobra, devolve 30 e o cursor do último", async () => {
    const trintaEUm = Array.from({ length: 31 }, (_, i) => crua(i));
    const { repositorio, listar } = repositorioCom(trintaEUm);
    const cursor = { visto: false, criadoEm: "2026-01-01T00:00:00+00:00", id: "x" };

    const resultado = await montar(comSessao, repositorio).execute(cursor);

    expect(listar).toHaveBeenCalledWith(cursor, 31);
    expect(resultado.ok && resultado.value.itens).toHaveLength(30);
    expect(resultado.ok && resultado.value.proximoCursor).toEqual({
      visto: false,
      criadoEm: crua(29).criadoEm,
      id: "a29",
    });
  });

  it("sem sobra, é a última página (sem cursor)", async () => {
    const { repositorio } = repositorioCom([crua(1), crua(2)]);

    const resultado = await montar(comSessao, repositorio).execute(null);

    expect(resultado.ok && resultado.value.itens.map((item) => item.id)).toEqual(["a1", "a2"]);
    expect(resultado.ok && resultado.value.proximoCursor).toBeNull();
  });

  it("o título e o link vêm da fonte que é dona do tipo, com o ator da sessão", async () => {
    const { repositorio } = repositorioCom([crua(1)]);

    const resultado = await montar(comSessao, repositorio).execute(null);

    expect(resultado.ok && resultado.value.itens[0]).toMatchObject({
      titulo: "Novo cliente (simples_nacional)",
      href: "/clientes/c1",
    });
  });

  it("tipo sem fonte registrada aparece com a mensagem, ou o título genérico, e o link do início", async () => {
    const { repositorio } = repositorioCom([
      crua(1, {
        tipo: "resumo_de_retirada",
        clienteId: null,
        fichaId: null,
        mensagem: "5 Clientes sem Responsável",
      }),
      crua(2, { tipo: "responsavel_retirado" }),
    ]);

    const resultado = await montar(comSessao, repositorio).execute(null);

    expect(resultado.ok && resultado.value.itens).toMatchObject([
      { titulo: "5 Clientes sem Responsável", href: "/" },
      { titulo: "Notificação", href: "/" },
    ]);
  });
});
