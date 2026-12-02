import type { RegistroAcaoDto } from "@/modules/auditoria/application/dtos/registro-acao.dto";
import type { NomesDeAtoresPort } from "@/modules/auditoria/application/ports/out/nomes-de-atores.provider";
import type {
  RegistroAcaoFiltro,
  RegistroAcaoRepository,
} from "@/modules/auditoria/application/ports/out/registro-acao.repository";
import type {
  AtorSessaoDto,
  SessaoPort,
} from "@/modules/auditoria/application/ports/out/sessao.provider";
import type { AppError } from "@/shared/errors/app.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { ATOR_DE_SISTEMA_ID } from "@/shared/kernel/ator-de-sistema";
import { err, ok, type Result } from "@/shared/kernel/result";

import { ListarRegistros } from "./listar-registros.use-case";

class SessaoFalsa implements SessaoPort {
  ator: AtorSessaoDto | null = { id: "admin-1", papel: "admin" };
  async usuarioAtual(): Promise<AtorSessaoDto | null> {
    return this.ator;
  }
}

class RegistroAcaoRepositoryFalso implements RegistroAcaoRepository {
  registros: RegistroAcaoDto[] = [];
  filtroRecebido?: RegistroAcaoFiltro;

  async salvar(): Promise<Result<void, AppError>> {
    return ok(undefined);
  }
  async listar(filtro: RegistroAcaoFiltro): Promise<Result<RegistroAcaoDto[], AppError>> {
    this.filtroRecebido = filtro;
    return ok(this.registros);
  }
}

class NomesFalsos implements NomesDeAtoresPort {
  consultas: string[][] = [];
  falha = false;
  async resolver(ids: readonly string[]): Promise<Result<Record<string, string>, AppError>> {
    this.consultas.push([...ids]);
    if (this.falha) return err(new PersistenciaError("caiu"));
    return ok(Object.fromEntries(ids.map((id) => [id, `Nome de ${id}`])));
  }
}

const REGISTRO_FALSO: RegistroAcaoDto = {
  id: "1",
  ator: "admin-1",
  setor: "administrativo",
  acao: "usuario.criar",
  alvo: "usuário x",
  resultado: "sucesso",
  dataHora: new Date().toISOString(),
};

describe("ListarRegistros", () => {
  it("devolve os registros para um Admin", async () => {
    const sessao = new SessaoFalsa();
    const repositorio = new RegistroAcaoRepositoryFalso();
    repositorio.registros = [REGISTRO_FALSO];

    const resultado = await new ListarRegistros(repositorio, sessao, new NomesFalsos()).execute();

    expect(resultado.ok).toBe(true);
    if (resultado.ok) {
      expect(resultado.value).toEqual([{ ...REGISTRO_FALSO, atorNome: "Nome de admin-1" }]);
    }
  });

  it("resolve o nome de todos os atores do feed numa chamada só, sem repetir id", async () => {
    const repositorio = new RegistroAcaoRepositoryFalso();
    repositorio.registros = [
      REGISTRO_FALSO,
      { ...REGISTRO_FALSO, id: "2" },
      { ...REGISTRO_FALSO, id: "3", ator: "func-1" },
    ];
    const nomes = new NomesFalsos();

    const resultado = await new ListarRegistros(repositorio, new SessaoFalsa(), nomes).execute();

    expect(nomes.consultas).toEqual([["admin-1", "func-1"]]);
    expect(resultado.ok && resultado.value.map((r) => r.atorNome)).toEqual([
      "Nome de admin-1",
      "Nome de admin-1",
      "Nome de func-1",
    ]);
  });

  it("feed vazio não consulta nomes", async () => {
    const nomes = new NomesFalsos();

    await new ListarRegistros(
      new RegistroAcaoRepositoryFalso(),
      new SessaoFalsa(),
      nomes,
    ).execute();

    expect(nomes.consultas).toEqual([]);
  });

  it("falha ao resolver os nomes mantém o feed com 'Nome indisponível', nunca o id", async () => {
    const repositorio = new RegistroAcaoRepositoryFalso();
    repositorio.registros = [REGISTRO_FALSO];
    const nomes = new NomesFalsos();
    nomes.falha = true;

    const resultado = await new ListarRegistros(repositorio, new SessaoFalsa(), nomes).execute();

    expect(resultado).toEqual(ok([{ ...REGISTRO_FALSO, atorNome: "Nome indisponível" }]));
  });

  it("falha ao resolver os nomes mantém 'Sistema' para o ator de sistema", async () => {
    const repositorio = new RegistroAcaoRepositoryFalso();
    repositorio.registros = [
      REGISTRO_FALSO,
      { ...REGISTRO_FALSO, id: "2", ator: ATOR_DE_SISTEMA_ID },
    ];
    const nomes = new NomesFalsos();
    nomes.falha = true;

    const resultado = await new ListarRegistros(repositorio, new SessaoFalsa(), nomes).execute();

    expect(resultado.ok && resultado.value.map((r) => r.atorNome)).toEqual([
      "Nome indisponível",
      "Sistema",
    ]);
  });

  it("nega acesso para quem não é Admin", async () => {
    const sessao = new SessaoFalsa();
    sessao.ator = { id: "func-1", papel: "funcionario" };
    const repositorio = new RegistroAcaoRepositoryFalso();

    const resultado = await new ListarRegistros(repositorio, sessao, new NomesFalsos()).execute();

    expect(resultado.ok).toBe(false);
  });

  it("nega acesso sem sessão", async () => {
    const sessao = new SessaoFalsa();
    sessao.ator = null;
    const repositorio = new RegistroAcaoRepositoryFalso();

    const resultado = await new ListarRegistros(repositorio, sessao, new NomesFalsos()).execute();

    expect(resultado.ok).toBe(false);
  });

  it("repassa setor, ator, ação, alvo e resultado ao repositório", async () => {
    const sessao = new SessaoFalsa();
    const repositorio = new RegistroAcaoRepositoryFalso();

    await new ListarRegistros(repositorio, sessao, new NomesFalsos()).execute({
      setor: "administrativo",
      ator: "admin-1",
      acao: "usuario.criar",
      alvo: "jessica",
      resultado: "sucesso",
    });

    expect(repositorio.filtroRecebido).toMatchObject({
      setor: "administrativo",
      ator: "admin-1",
      acao: "usuario.criar",
      alvo: "jessica",
      resultado: "sucesso",
    });
  });

  it("converte o período (yyyy-mm-dd) no dia inteiro em horário de São Paulo, início e fim inclusive", async () => {
    const sessao = new SessaoFalsa();
    const repositorio = new RegistroAcaoRepositoryFalso();

    await new ListarRegistros(repositorio, sessao, new NomesFalsos()).execute({
      dataInicio: "2026-09-01",
      dataFim: "2026-09-22",
    });

    expect(repositorio.filtroRecebido?.dataInicio).toBe("2026-09-01T03:00:00.000Z");
    expect(repositorio.filtroRecebido?.dataFim).toBe("2026-09-23T02:59:59.999Z");
  });

  it("inclui um registro perto da meia-noite de São Paulo que cai no dia seguinte em UTC", async () => {
    const sessao = new SessaoFalsa();
    const repositorio = new RegistroAcaoRepositoryFalso();

    await new ListarRegistros(repositorio, sessao, new NomesFalsos()).execute({
      dataInicio: "2026-09-29",
      dataFim: "2026-09-29",
    });

    const instante = new Date("2026-09-30T02:30:00.000Z");
    expect(instante.toISOString() >= repositorio.filtroRecebido!.dataInicio!).toBe(true);
    expect(instante.toISOString() <= repositorio.filtroRecebido!.dataFim!).toBe(true);
  });

  it("sem período informado, não filtra por data", async () => {
    const sessao = new SessaoFalsa();
    const repositorio = new RegistroAcaoRepositoryFalso();

    await new ListarRegistros(repositorio, sessao, new NomesFalsos()).execute();

    expect(repositorio.filtroRecebido?.dataInicio).toBeUndefined();
    expect(repositorio.filtroRecebido?.dataFim).toBeUndefined();
  });
});
