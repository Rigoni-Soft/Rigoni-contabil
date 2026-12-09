import type {
  AuditoriaPort,
  RegistrarAcaoAuditoria,
} from "@/modules/usuarios/application/ports/out/auditoria.provider";
import type { AuthAdminPort } from "@/modules/usuarios/application/ports/out/auth-admin.provider";
import type { AvatarArmazenamentoPort } from "@/modules/usuarios/application/ports/out/avatar-armazenamento.provider";
import type { AvatarMarcaPort } from "@/modules/usuarios/application/ports/out/avatar-marca.provider";
import type { DesativacaoPort } from "@/modules/usuarios/application/ports/out/desativacao.provider";
import type { RegistroDeErrosPort } from "@/modules/usuarios/application/ports/out/registro-de-erros.provider";
import type { SessaoPort } from "@/modules/usuarios/application/ports/out/sessao.provider";
import type { UsuarioRepository } from "@/modules/usuarios/application/ports/out/usuario.repository";
import { Usuario, type UsuarioId } from "@/modules/usuarios/domain/entities/usuario.entity";
import { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { err, ok, type Result } from "@/shared/kernel/result";

import { DesativarUsuario } from "./desativar-usuario.use-case";

const erros: RegistroDeErrosPort = { registrar: jest.fn() };

class FalhaTecnica extends AppError {
  readonly code = "PERSISTENCIA_ERROR";
}

function usuario(
  id: string,
  papel: string,
  extras: { setor?: string; avatar?: string; desativadoEm?: string; banidoEm?: string } = {},
): Usuario {
  const resultado = Usuario.builder()
    .comId(id)
    .comNome(`Nome ${id}`)
    .comEmail(`${id}@rigonicontabil.local`)
    .comPapel(papel)
    .comSetor(extras.setor ?? "simples_nacional")
    .comSenhaTrocadaEm("2026-01-01T00:00:00.000Z")
    .comAvatarAtualizadoEm(extras.avatar ?? null)
    .comDesativadoEm(extras.desativadoEm ?? null)
    .comBanidoEm(extras.banidoEm ?? null)
    .build();
  if (!resultado.ok) throw new Error("setup inválido");
  return resultado.value;
}

const doAdm = () => usuario("adm-1", "funcionario", { setor: "administrativo" });
const admin = () => usuario("admin-1", "admin", { setor: "administrativo" });

function montar(opcoes: { atorId?: string | null; perfis?: Usuario[]; semRls?: Usuario[] } = {}) {
  const perfis = opcoes.perfis ?? [doAdm(), usuario("func-1", "funcionario")];
  const chamadas: string[] = [];
  const falhas: {
    desativar?: AppError;
    banir?: AppError;
    bloquear?: AppError;
    buscar?: AppError;
    apagarFoto?: AppError;
    zerarFoto?: AppError;
  } = {};

  const sessao = {
    usuarioAtualId: async () => (opcoes.atorId === undefined ? "adm-1" : opcoes.atorId),
  } as unknown as SessaoPort;
  const usuarios = {
    buscarPorId: async (id: UsuarioId): Promise<Result<Usuario | null, AppError>> =>
      falhas.buscar ? err(falhas.buscar) : ok(perfis.find((p) => p.id === id) ?? null),
    listarAtivos: async () => ok(perfis.filter((p) => !p.estaDesativado())),
  } as unknown as UsuarioRepository;
  const desativacao: DesativacaoPort = {
    desativar: async (alvo, ator) => {
      chamadas.push(`desativar:${alvo}:${ator}`);
      return falhas.desativar ? err(falhas.desativar) : ok(undefined);
    },
    contarTrabalho: async () => ok({ clientesSoltos: 0, atendimentosDevolvidos: 0 }),
    registrarBloqueio: async (alvo) => {
      chamadas.push(`bloquear:${alvo}`);
      return falhas.bloquear ? err(falhas.bloquear) : ok(undefined);
    },
  };
  const authAdmin = {
    banirConta: async (id: string) => {
      chamadas.push(`banir:${id}`);
      return falhas.banir ? err(falhas.banir) : ok(undefined);
    },
  } as unknown as AuthAdminPort;

  const armazenamento = {
    apagar: async (id: string) => {
      chamadas.push(`apagar-foto:${id}`);
      return falhas.apagarFoto ? err(falhas.apagarFoto) : ok(undefined);
    },
  } as unknown as AvatarArmazenamentoPort;
  const marca: AvatarMarcaPort = {
    definir: async (id, em) => {
      chamadas.push(`zerar-foto:${id}:${em === null ? "null" : "data"}`);
      return falhas.zerarFoto ? err(falhas.zerarFoto) : ok(undefined);
    },
  };

  const registros: RegistrarAcaoAuditoria[] = [];
  const auditoria: AuditoriaPort = {
    registrar: async (registro) => {
      registros.push(registro);
      return ok(undefined);
    },
  };

  return {
    casoDeUso: new DesativarUsuario(
      sessao,
      usuarios,
      desativacao,
      authAdmin,
      armazenamento,
      marca,
      auditoria,
      erros,
      {
        buscarPorId: async (id: UsuarioId) =>
          ok((opcoes.semRls ?? []).find((p) => p.id === id) ?? null),
      },
    ),
    registros,
    chamadas,
    falhas,
  };
}

describe("DesativarUsuario", () => {
  it("o ADM desativa Funcionário: marca/audita e depois bane a conta", async () => {
    const { casoDeUso, chamadas } = montar();

    const resultado = await casoDeUso.execute({ usuarioId: "func-1" });

    expect(resultado.ok).toBe(true);
    expect(chamadas).toEqual([
      "desativar:func-1:adm-1",
      "banir:func-1",
      "bloquear:func-1",
      "apagar-foto:func-1",
    ]);
  });

  it("o ADM desativa Líder de setor", async () => {
    const { casoDeUso, chamadas } = montar({
      perfis: [doAdm(), usuario("lider-1", "lider_setor")],
    });

    expect((await casoDeUso.execute({ usuarioId: "lider-1" })).ok).toBe(true);
    expect(chamadas).toContain("banir:lider-1");
  });

  it.each([
    ["sem sessão", { atorId: null }, "func-1"],
    [
      "ator Líder",
      {
        atorId: "lider-1",
        perfis: [usuario("lider-1", "lider_setor"), usuario("func-1", "funcionario")],
      },
      "func-1",
    ],
    [
      "ator do ADM desativado",
      {
        perfis: [
          (() => {
            const r = Usuario.builder()
              .comId("adm-1")
              .comNome("Nome adm-1")
              .comEmail("adm-1@rigonicontabil.local")
              .comPapel("funcionario")
              .comSetor("administrativo")
              .comSenhaTrocadaEm("2026-01-01T00:00:00.000Z")
              .comDesativadoEm(new Date().toISOString())
              .build();
            if (!r.ok) throw new Error("setup inválido");
            return r.value;
          })(),
          usuario("func-1", "funcionario"),
        ],
      },
      "func-1",
    ],
    ["alvo é a própria conta", {}, "adm-1"],
    [
      "Admin fora do ADM",
      { atorId: "admin-1", perfis: [admin(), usuario("func-1", "funcionario")] },
      "func-1",
    ],
    ["alvo é outro Admin", { perfis: [doAdm(), usuario("admin-2", "admin")] }, "admin-2"],
  ])("recusa (%s) sem tocar em nada", async (_nome, opcoes, alvo) => {
    const { casoDeUso, chamadas } = montar(opcoes);

    const resultado = await casoDeUso.execute({ usuarioId: alvo });

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error.code).toBe("FORBIDDEN");
    expect(chamadas).toEqual([]);
  });

  it("o Admin não desativa o último usuário ativo do ADM, e a recusa fica na auditoria", async () => {
    const { casoDeUso, chamadas, registros } = montar({
      atorId: "admin-1",
      perfis: [admin(), doAdm()],
    });

    const resultado = await casoDeUso.execute({ usuarioId: "adm-1" });

    expect(!resultado.ok && resultado.error.message).toMatch(/último usuário ativo/);
    expect(chamadas).toEqual([]);
    expect(registros).toEqual([
      {
        ator: "admin-1",
        setor: "administrativo",
        acao: "usuario.desativar",
        alvo: "adm-1@rigonicontabil.local",
        resultado: "falha",
      },
    ]);
  });

  it("quem ainda não trocou a Senha provisória não conta como outro usuário do ADM", async () => {
    const pendente = Usuario.builder()
      .comId("adm-2")
      .comNome("Nome adm-2")
      .comEmail("adm-2@rigonicontabil.local")
      .comPapel("funcionario")
      .comSetor("administrativo")
      .build();
    if (!pendente.ok) throw new Error("setup inválido");
    const { casoDeUso, chamadas } = montar({
      atorId: "admin-1",
      perfis: [admin(), doAdm(), pendente.value],
    });

    const resultado = await casoDeUso.execute({ usuarioId: "adm-1" });

    expect(!resultado.ok && resultado.error.message).toMatch(/último usuário ativo/);
    expect(chamadas).toEqual([]);
  });

  it("recusa que só o banco detecta fica na auditoria e no registro de erros", async () => {
    const { casoDeUso, falhas, registros } = montar();
    falhas.desativar = new ForbiddenError("Ação não permitida.");

    const resultado = await casoDeUso.execute({ usuarioId: "func-1" });

    expect(!resultado.ok && resultado.error.code).toBe("FORBIDDEN");
    expect(registros).toEqual([
      {
        ator: "adm-1",
        setor: "simples_nacional",
        acao: "usuario.desativar",
        alvo: "func-1@rigonicontabil.local",
        resultado: "falha",
      },
    ]);
    expect(erros.registrar).toHaveBeenCalledWith(
      "O banco recusou a ação sobre a pessoa:",
      "Ação não permitida.",
    );
  });

  it("alvo fora da visão do ator é auditado com o e-mail e o Setor dele", async () => {
    const { casoDeUso, registros } = montar({
      atorId: "lider-1",
      perfis: [usuario("lider-1", "lider_setor")],
      semRls: [usuario("func-rh", "funcionario", { setor: "rh" })],
    });

    await casoDeUso.execute({ usuarioId: "func-rh" });

    expect(registros).toEqual([
      expect.objectContaining({ setor: "rh", alvo: "func-rh@rigonicontabil.local" }),
    ]);
  });

  it("alvo inexistente devolve erro de validação", async () => {
    const { casoDeUso, chamadas } = montar();

    const resultado = await casoDeUso.execute({ usuarioId: "fantasma" });

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error.code).toBe("VALIDATION_ERROR");
    expect(chamadas).toEqual([]);
  });

  it("quem não é do ADM recebe recusa auditada num alvo que não existe", async () => {
    const { casoDeUso, chamadas, registros } = montar({
      atorId: "lider-1",
      perfis: [usuario("lider-1", "lider_setor")],
    });

    const resultado = await casoDeUso.execute({ usuarioId: "invisivel" });

    expect(!resultado.ok && resultado.error.code).toBe("FORBIDDEN");
    expect(chamadas).toEqual([]);
    expect(registros).toEqual([
      {
        ator: "lider-1",
        setor: "simples_nacional",
        acao: "usuario.desativar",
        alvo: "invisivel",
        resultado: "falha",
      },
    ]);
  });

  it("erro técnico ao buscar perfil propaga o erro original", async () => {
    const { casoDeUso, falhas } = montar();
    falhas.buscar = new FalhaTecnica("banco fora");

    const resultado = await casoDeUso.execute({ usuarioId: "func-1" });

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error.code).toBe("PERSISTENCIA_ERROR");
  });

  it("falha ao marcar/auditar não bane a conta", async () => {
    const { casoDeUso, chamadas, falhas } = montar();
    falhas.desativar = new FalhaTecnica("rpc falhou");

    const resultado = await casoDeUso.execute({ usuarioId: "func-1" });

    expect(resultado.ok).toBe(false);
    expect(chamadas).toEqual(["desativar:func-1:adm-1"]);
  });

  it("falha no ban devolve o erro e não registra o bloqueio (fica pendente na lista)", async () => {
    const { casoDeUso, chamadas, falhas } = montar();
    falhas.banir = new FalhaTecnica("auth fora");

    const resultado = await casoDeUso.execute({ usuarioId: "func-1" });

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) {
      expect(resultado.error.code).toBe("INCONSISTENT_STATE");
      expect(resultado.error.message).toMatch(/Usuário desativado, mas o bloqueio da conta falhou/);
    }
    expect(chamadas).not.toContain("bloquear:func-1");
  });

  it("falha ao registrar o bloqueio também fica pendente, sem sucesso total", async () => {
    const { casoDeUso, falhas } = montar();
    falhas.bloquear = new FalhaTecnica("banco fora");

    const resultado = await casoDeUso.execute({ usuarioId: "func-1" });

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error.code).toBe("INCONSISTENT_STATE");
  });

  it("repetir sobre conta já desativada conclui o bloqueio pendente", async () => {
    const { casoDeUso, chamadas } = montar();

    await casoDeUso.execute({ usuarioId: "func-1" });
    await casoDeUso.execute({ usuarioId: "func-1" });

    expect(chamadas.filter((c) => c === "banir:func-1")).toHaveLength(2);
  });

  describe("foto do avatar (ADR 0012)", () => {
    const comFoto = () => [
      doAdm(),
      usuario("func-1", "funcionario", { avatar: "2026-11-01T10:00:00Z" }),
    ];

    it("com foto, apaga o objeto e zera a coluna depois do banimento", async () => {
      const { casoDeUso, chamadas } = montar({ perfis: comFoto() });

      const resultado = await casoDeUso.execute({ usuarioId: "func-1" });

      expect(resultado.ok).toBe(true);
      expect(chamadas).toEqual([
        "desativar:func-1:adm-1",
        "banir:func-1",
        "bloquear:func-1",
        "apagar-foto:func-1",
        "zerar-foto:func-1:null",
      ]);
    });

    it("sem foto na coluna, apaga o objeto (pode haver um órfão) mas não toca na coluna", async () => {
      const { casoDeUso, chamadas } = montar();

      await casoDeUso.execute({ usuarioId: "func-1" });

      expect(chamadas).toContain("apagar-foto:func-1");
      expect(chamadas.some((c) => c.startsWith("zerar-foto"))).toBe(false);
    });

    it("se apagar falha, a coluna continua preenchida e a conta fica com conclusão pendente", async () => {
      const { casoDeUso, chamadas, falhas } = montar({ perfis: comFoto() });
      falhas.apagarFoto = new FalhaTecnica("storage fora");

      const resultado = await casoDeUso.execute({ usuarioId: "func-1" });

      expect(resultado.ok).toBe(false);
      if (!resultado.ok) {
        expect(resultado.error.code).toBe("INCONSISTENT_STATE");
        expect(resultado.error.message).toMatch(/a foto não foi apagada/);
        expect(resultado.error.message).toMatch(/conclusão pendente/);
      }
      expect(chamadas).not.toContain("zerar-foto:func-1:null");
      expect(chamadas).toContain("bloquear:func-1");
    });

    it("se zerar a coluna falha, também fica pendente", async () => {
      const { casoDeUso, falhas } = montar({ perfis: comFoto() });
      falhas.zerarFoto = new FalhaTecnica("banco fora");

      const resultado = await casoDeUso.execute({ usuarioId: "func-1" });

      expect(resultado.ok).toBe(false);
      if (!resultado.ok) expect(resultado.error.code).toBe("INCONSISTENT_STATE");
    });

    it("a falha do ban não impede apagar a foto, e a mensagem cita as duas pendências", async () => {
      const { casoDeUso, chamadas, falhas } = montar({ perfis: comFoto() });
      falhas.banir = new FalhaTecnica("auth fora");
      falhas.apagarFoto = new FalhaTecnica("storage fora");

      const resultado = await casoDeUso.execute({ usuarioId: "func-1" });

      expect(chamadas).toContain("apagar-foto:func-1");
      expect(resultado.ok).toBe(false);
      if (!resultado.ok) {
        expect(resultado.error.message).toMatch(
          /o bloqueio da conta falhou e a foto não foi apagada/,
        );
      }
    });

    it("repetir com o ban já confirmado refaz só a foto", async () => {
      const { casoDeUso, chamadas } = montar({
        perfis: [
          doAdm(),
          usuario("func-1", "funcionario", {
            avatar: "2026-11-01T10:00:00Z",
            desativadoEm: "2026-11-10T10:00:00Z",
            banidoEm: "2026-11-10T10:00:01Z",
          }),
        ],
      });

      const resultado = await casoDeUso.execute({ usuarioId: "func-1" });

      expect(resultado.ok).toBe(true);
      expect(chamadas).toEqual([
        "desativar:func-1:adm-1",
        "apagar-foto:func-1",
        "zerar-foto:func-1:null",
      ]);
    });

    it("repetir com tudo concluído reafirma a desativação e reapaga a foto (idempotente), sem banir nem zerar a coluna", async () => {
      const { casoDeUso, chamadas } = montar({
        perfis: [
          doAdm(),
          usuario("func-1", "funcionario", {
            desativadoEm: "2026-11-10T10:00:00Z",
            banidoEm: "2026-11-10T10:00:01Z",
          }),
        ],
      });

      expect((await casoDeUso.execute({ usuarioId: "func-1" })).ok).toBe(true);
      expect(chamadas).toEqual(["desativar:func-1:adm-1", "apagar-foto:func-1"]);
    });
  });
});
