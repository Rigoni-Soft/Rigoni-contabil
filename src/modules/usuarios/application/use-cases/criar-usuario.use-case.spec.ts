import type {
  AuditoriaPort,
  RegistrarAcaoAuditoria,
} from "@/modules/usuarios/application/ports/out/auditoria.provider";
import type { AuthAdminPort } from "@/modules/usuarios/application/ports/out/auth-admin.provider";
import type { RegistroDeErrosPort } from "@/modules/usuarios/application/ports/out/registro-de-erros.provider";
import type { SessaoPort } from "@/modules/usuarios/application/ports/out/sessao.provider";
import type { UsuarioRepository } from "@/modules/usuarios/application/ports/out/usuario.repository";
import { Usuario, type UsuarioId } from "@/modules/usuarios/domain/entities/usuario.entity";
import type { AppError } from "@/shared/errors/app.error";
import { EstadoInconsistenteError } from "@/shared/errors/estado-inconsistente.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok, type Result } from "@/shared/kernel/result";

import { CriarUsuario } from "./criar-usuario.use-case";

const erros: RegistroDeErrosPort = { registrar: jest.fn() };

function usuarioFalso(id: string, papel: string, setor = "administrativo"): Usuario {
  const resultado = Usuario.builder()
    .comId(id)
    .comNome("Alguém")
    .comEmail("alguem@rigonicontabil.local")
    .comPapel(papel)
    .comSetor(setor)
    .comSenhaTrocadaEm("2026-01-01T00:00:00.000Z")
    .build();
  if (!resultado.ok) throw new Error("setup inválido");
  return resultado.value;
}

class SessaoFalsa implements SessaoPort {
  atorId: UsuarioId | null = "lider-1" as UsuarioId;
  async autenticar(): Promise<Result<void, AppError>> {
    return ok(undefined);
  }
  async encerrar(): Promise<Result<void, AppError>> {
    return ok(undefined);
  }
  async usuarioAtualId(): Promise<UsuarioId | null> {
    return this.atorId;
  }
  async trocarSenha(): Promise<Result<void, AppError>> {
    return ok(undefined);
  }
}

class UsuarioRepositoryFalso implements UsuarioRepository {
  ator: Usuario | null = usuarioFalso("lider-1", "lider_setor", "simples_nacional");
  criado: Usuario | null = null;
  erroAoCriar = false;
  erroTecnicoAoBuscarAtor: AppError | null = null;

  async buscarPorId(id: UsuarioId): Promise<Result<Usuario | null, AppError>> {
    if (this.erroTecnicoAoBuscarAtor) return err(this.erroTecnicoAoBuscarAtor);
    return ok(id === "lider-1" ? this.ator : null);
  }
  async listarComDesativacaoPendente(): Promise<Result<Usuario[], AppError>> {
    return ok([]);
  }
  async buscarLiderAtivoDoSetor(): Promise<Result<Usuario | null, AppError>> {
    return ok(null);
  }
  async listarAtivos(): Promise<Result<Usuario[], AppError>> {
    return ok([]);
  }
  async criar(usuario: Usuario): Promise<Result<void, AppError>> {
    if (this.erroAoCriar) return err(new ValidationError("falha ao salvar"));
    this.criado = usuario;
    return ok(undefined);
  }
  async marcarSenhaTrocada(): Promise<Result<void, AppError>> {
    return ok(undefined);
  }
}

class AuthAdminFalso implements AuthAdminPort {
  idGerado = "novo-usuario-1";
  senhaGerada = "AAAAAAAAAAAA";
  erro: AppError | null = null;
  erroAoRemover: AppError | null = null;
  contasRemovidas: string[] = [];
  async criarConta(): Promise<Result<{ id: string; senhaProvisoria: string }, AppError>> {
    return this.erro
      ? err(this.erro)
      : ok({ id: this.idGerado, senhaProvisoria: this.senhaGerada });
  }
  async banirConta(): Promise<Result<void, AppError>> {
    return ok(undefined);
  }
  async removerConta(id: string): Promise<Result<void, AppError>> {
    this.contasRemovidas.push(id);
    return this.erroAoRemover ? err(this.erroAoRemover) : ok(undefined);
  }
}

class AuditoriaFalsa implements AuditoriaPort {
  registros: RegistrarAcaoAuditoria[] = [];
  erroNoSucesso: AppError | null = null;
  async registrar(input: RegistrarAcaoAuditoria): Promise<Result<void, AppError>> {
    this.registros.push(input);
    if (input.resultado === "sucesso" && this.erroNoSucesso) return err(this.erroNoSucesso);
    return ok(undefined);
  }
}

const INPUT_VALIDO = {
  nome: "Jéssica Souza",
  email: "jessica@rigonicontabil.local",
  papel: "funcionario" as const,
  setor: "simples_nacional",
};

describe("CriarUsuario", () => {
  it("o Líder cria um Funcionário do próprio Setor: gera senha provisória, cria no Auth, salva o perfil e registra sucesso na auditoria", async () => {
    const sessao = new SessaoFalsa();
    const usuarios = new UsuarioRepositoryFalso();
    const authAdmin = new AuthAdminFalso();
    const auditoria = new AuditoriaFalsa();

    const resultado = await new CriarUsuario(sessao, usuarios, authAdmin, auditoria, erros).execute(
      INPUT_VALIDO,
    );

    expect(resultado.ok).toBe(true);
    if (resultado.ok) {
      expect(resultado.value.senhaProvisoria).toHaveLength(12);
      expect(resultado.value.usuario.id).toBe("novo-usuario-1");
      expect(resultado.value.usuario.papel).toBe("funcionario");
    }
    expect(usuarios.criado?.id).toBe("novo-usuario-1");
    expect(auditoria.registros).toEqual([
      expect.objectContaining({
        ator: "lider-1",
        setor: "simples_nacional",
        acao: "usuario.criar",
        alvo: "jessica@rigonicontabil.local",
        resultado: "sucesso",
      }),
    ]);
  });

  it.each([
    ["o ADM cadastra Líder de outro Setor", "funcionario", "administrativo", "lider_setor", "rh"],
    [
      "o Admin cadastra Funcionário dentro do ADM",
      "admin",
      "administrativo",
      "funcionario",
      "administrativo",
    ],
  ] as const)("%s", async (_caso, papelDoAtor, setorDoAtor, papel, setor) => {
    const usuarios = new UsuarioRepositoryFalso();
    usuarios.ator = usuarioFalso("lider-1", papelDoAtor, setorDoAtor);

    const resultado = await new CriarUsuario(
      new SessaoFalsa(),
      usuarios,
      new AuthAdminFalso(),
      new AuditoriaFalsa(),
      erros,
    ).execute({ ...INPUT_VALIDO, papel, setor });

    expect(resultado.ok).toBe(true);
  });

  it("o Admin não cadastra fora do ADM, e a recusa fica na auditoria", async () => {
    const usuarios = new UsuarioRepositoryFalso();
    usuarios.ator = usuarioFalso("lider-1", "admin");
    const auditoria = new AuditoriaFalsa();

    const resultado = await new CriarUsuario(
      new SessaoFalsa(),
      usuarios,
      new AuthAdminFalso(),
      auditoria,
      erros,
    ).execute(INPUT_VALIDO);

    expect(!resultado.ok && resultado.error.code).toBe("FORBIDDEN");
    expect(usuarios.criado).toBeNull();
    expect(auditoria.registros).toEqual([
      expect.objectContaining({ acao: "usuario.criar", resultado: "falha" }),
    ]);
  });

  it("Líder de setor cria Funcionário do próprio Setor", async () => {
    const sessao = new SessaoFalsa();
    const usuarios = new UsuarioRepositoryFalso();
    usuarios.ator = usuarioFalso("lider-1", "lider_setor", "simples_nacional");
    const authAdmin = new AuthAdminFalso();
    const auditoria = new AuditoriaFalsa();

    const resultado = await new CriarUsuario(sessao, usuarios, authAdmin, auditoria, erros).execute(
      INPUT_VALIDO,
    );

    expect(resultado.ok).toBe(true);
    expect(usuarios.criado?.id).toBe("novo-usuario-1");
  });

  it("nega quando Líder tenta cadastrar em outro Setor", async () => {
    const sessao = new SessaoFalsa();
    const usuarios = new UsuarioRepositoryFalso();
    usuarios.ator = usuarioFalso("lider-1", "lider_setor", "administrativo");
    const authAdmin = new AuthAdminFalso();
    const auditoria = new AuditoriaFalsa();

    const resultado = await new CriarUsuario(sessao, usuarios, authAdmin, auditoria, erros).execute(
      INPUT_VALIDO,
    );

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error).toBeInstanceOf(ForbiddenError);
    expect(usuarios.criado).toBeNull();
  });

  it("nega quando Líder tenta cadastrar outro Líder", async () => {
    const sessao = new SessaoFalsa();
    const usuarios = new UsuarioRepositoryFalso();
    usuarios.ator = usuarioFalso("lider-1", "lider_setor", "simples_nacional");
    const authAdmin = new AuthAdminFalso();
    const auditoria = new AuditoriaFalsa();

    const resultado = await new CriarUsuario(sessao, usuarios, authAdmin, auditoria, erros).execute(
      {
        ...INPUT_VALIDO,
        papel: "lider_setor",
      },
    );

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error).toBeInstanceOf(ForbiddenError);
    expect(usuarios.criado).toBeNull();
  });

  it("nega quando quem chama é um Funcionário", async () => {
    const sessao = new SessaoFalsa();
    const usuarios = new UsuarioRepositoryFalso();
    usuarios.ator = usuarioFalso("lider-1", "funcionario");
    const authAdmin = new AuthAdminFalso();
    const auditoria = new AuditoriaFalsa();

    const resultado = await new CriarUsuario(sessao, usuarios, authAdmin, auditoria, erros).execute(
      INPUT_VALIDO,
    );

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error).toBeInstanceOf(ForbiddenError);
    expect(usuarios.criado).toBeNull();
  });

  it("nega quando o Líder foi desativado mas a sessão ainda vale (#58)", async () => {
    const usuarios = new UsuarioRepositoryFalso();
    const lider = Usuario.builder()
      .comId("lider-1")
      .comNome("Alguém")
      .comEmail("alguem@rigonicontabil.local")
      .comPapel("lider_setor")
      .comSetor("simples_nacional")
      .comSenhaTrocadaEm("2026-01-01T00:00:00.000Z")
      .comDesativadoEm("2026-10-01T00:00:00Z")
      .build();
    if (!lider.ok) throw new Error("setup inválido");
    usuarios.ator = lider.value;

    const resultado = await new CriarUsuario(
      new SessaoFalsa(),
      usuarios,
      new AuthAdminFalso(),
      new AuditoriaFalsa(),
      erros,
    ).execute(INPUT_VALIDO);

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error).toBeInstanceOf(ForbiddenError);
    expect(usuarios.criado).toBeNull();
  });

  it("propaga o erro tecnico (nao 'sem permissao') quando buscarPorId do ator falha", async () => {
    const sessao = new SessaoFalsa();
    const usuarios = new UsuarioRepositoryFalso();
    usuarios.erroTecnicoAoBuscarAtor = new ForbiddenError("Falha ao buscar perfil: indisponível");
    const authAdmin = new AuthAdminFalso();
    const auditoria = new AuditoriaFalsa();

    const resultado = await new CriarUsuario(sessao, usuarios, authAdmin, auditoria, erros).execute(
      INPUT_VALIDO,
    );

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error.message).not.toMatch(/Admin cadastra/);
    expect(usuarios.criado).toBeNull();
  });

  it("nega sem sessão", async () => {
    const sessao = new SessaoFalsa();
    sessao.atorId = null;
    const resultado = await new CriarUsuario(
      sessao,
      new UsuarioRepositoryFalso(),
      new AuthAdminFalso(),
      new AuditoriaFalsa(),
      erros,
    ).execute(INPUT_VALIDO);

    expect(resultado.ok).toBe(false);
  });

  it("devolve erro e registra falha na auditoria quando o e-mail já existe", async () => {
    const sessao = new SessaoFalsa();
    const usuarios = new UsuarioRepositoryFalso();
    const authAdmin = new AuthAdminFalso();
    authAdmin.erro = new ValidationError("E-mail já cadastrado.", { email: ["já cadastrado"] });
    const auditoria = new AuditoriaFalsa();

    const resultado = await new CriarUsuario(sessao, usuarios, authAdmin, auditoria, erros).execute(
      INPUT_VALIDO,
    );

    expect(resultado.ok).toBe(false);
    expect(usuarios.criado).toBeNull();
    expect(auditoria.registros).toEqual([expect.objectContaining({ resultado: "falha" })]);
  });

  it("devolve erro e registra falha na auditoria quando salvar o perfil falha", async () => {
    const sessao = new SessaoFalsa();
    const usuarios = new UsuarioRepositoryFalso();
    usuarios.erroAoCriar = true;
    const authAdmin = new AuthAdminFalso();
    const auditoria = new AuditoriaFalsa();

    const resultado = await new CriarUsuario(sessao, usuarios, authAdmin, auditoria, erros).execute(
      INPUT_VALIDO,
    );

    expect(resultado.ok).toBe(false);
    expect(auditoria.registros).toEqual([expect.objectContaining({ resultado: "falha" })]);
  });

  it("compensa (remove a conta Auth) quando o INSERT em perfis falha depois da conta já criada", async () => {
    const sessao = new SessaoFalsa();
    const usuarios = new UsuarioRepositoryFalso();
    usuarios.erroAoCriar = true;
    const authAdmin = new AuthAdminFalso();
    const auditoria = new AuditoriaFalsa();

    await new CriarUsuario(sessao, usuarios, authAdmin, auditoria, erros).execute(INPUT_VALIDO);

    expect(authAdmin.contasRemovidas).toEqual(["novo-usuario-1"]);
  });

  it("compensa quando a auditoria de sucesso falha (auditoria deixou de ser best-effort no caminho feliz)", async () => {
    const sessao = new SessaoFalsa();
    const usuarios = new UsuarioRepositoryFalso();
    const authAdmin = new AuthAdminFalso();
    const auditoria = new AuditoriaFalsa();
    auditoria.erroNoSucesso = new ValidationError("falha ao gravar auditoria");

    const resultado = await new CriarUsuario(sessao, usuarios, authAdmin, auditoria, erros).execute(
      INPUT_VALIDO,
    );

    expect(resultado.ok).toBe(false);
    expect(authAdmin.contasRemovidas).toEqual(["novo-usuario-1"]);
  });

  it("distingue falha da própria compensação: erro específico, registro de auditoria próprio e log sem senha", async () => {
    const sessao = new SessaoFalsa();
    const usuarios = new UsuarioRepositoryFalso();
    usuarios.erroAoCriar = true;
    const authAdmin = new AuthAdminFalso();
    authAdmin.erroAoRemover = new ValidationError("falha ao remover conta");
    const auditoria = new AuditoriaFalsa();
    jest.mocked(erros.registrar).mockClear();

    const resultado = await new CriarUsuario(sessao, usuarios, authAdmin, auditoria, erros).execute(
      INPUT_VALIDO,
    );

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) {
      expect(resultado.error).toBeInstanceOf(EstadoInconsistenteError);
      expect(resultado.error.code).toBe("INCONSISTENT_STATE");
    }
    expect(auditoria.registros).toEqual([
      expect.objectContaining({ resultado: "falha_compensacao" }),
    ]);
    const [, ...mensagensLogadas] = jest.mocked(erros.registrar).mock
      .calls[0] as unknown as string[];
    expect(mensagensLogadas.join(" ")).not.toContain(authAdmin.senhaGerada);
  });

  it("quando a compensação tem sucesso, devolve o erro original (não o de estado inconsistente) e audita 'falha'", async () => {
    const sessao = new SessaoFalsa();
    const usuarios = new UsuarioRepositoryFalso();
    usuarios.erroAoCriar = true;
    const authAdmin = new AuthAdminFalso();
    const auditoria = new AuditoriaFalsa();

    const resultado = await new CriarUsuario(sessao, usuarios, authAdmin, auditoria, erros).execute(
      INPUT_VALIDO,
    );

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error.message).toBe("falha ao salvar");
    expect(auditoria.registros).toEqual([expect.objectContaining({ resultado: "falha" })]);
  });
});
