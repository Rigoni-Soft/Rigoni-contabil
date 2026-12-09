import type { SessaoPort } from "@/modules/usuarios/application/ports/out/sessao.provider";
import type { UsuarioRepository } from "@/modules/usuarios/application/ports/out/usuario.repository";
import { Usuario } from "@/modules/usuarios/domain/entities/usuario.entity";
import { ok } from "@/shared/kernel/result";

import { ListarPessoas } from "./listar-pessoas.use-case";

type Dados = { papel?: string; setor?: string; desativado?: boolean };

function usuario(id: string, dados: Dados = {}): Usuario {
  const { papel = "funcionario", setor = "simples_nacional", desativado = false } = dados;
  const builder = Usuario.builder()
    .comId(id)
    .comNome(`Nome ${id}`)
    .comEmail(`${id}@rigonicontabil.local`)
    .comPapel(papel)
    .comSetor(setor)
    .comSenhaTrocadaEm("2026-01-01T00:00:00.000Z");
  if (desativado) builder.comDesativadoEm("2026-02-01T00:00:00.000Z");
  const resultado = builder.build();
  if (!resultado.ok) throw new Error("setup inválido");
  return resultado.value;
}

const ADMIN = usuario("admin", { papel: "admin", setor: "administrativo" });
const DO_ADM = usuario("adm", { setor: "administrativo" });
const LIDER_RH = usuario("lider-rh", { papel: "lider_setor", setor: "rh" });
const FUNC_SN = usuario("func-sn");
const SAIU = usuario("saiu", { setor: "rh", desativado: true });
const TODOS = [ADMIN, DO_ADM, FUNC_SN, LIDER_RH, SAIU];

function montar(ator: Usuario | null) {
  const buscas: (readonly string[])[] = [];
  const sessao = { usuarioAtualId: async () => ator?.id ?? null } as unknown as SessaoPort;
  const usuarios = {
    buscarPorId: async () => ok(ator),
    listarAtivos: async () => ok(TODOS.filter((u) => !u.estaDesativado())),
    listarPessoas: async (padroes: readonly string[]) => {
      buscas.push(padroes);
      return ok(TODOS);
    },
  } as unknown as UsuarioRepository;
  return { caso: new ListarPessoas(sessao, usuarios), buscas };
}

async function listar(ator: Usuario, filtro = {}) {
  const resultado = await montar(ator).caso.execute(filtro);
  if (!resultado.ok) throw new Error(resultado.error.message);
  return resultado.value;
}

const ids = (pessoas: { id: string }[]) => pessoas.map((p) => p.id);
const acoesPorId = (pessoas: { id: string; acoes: string[] }[]) =>
  Object.fromEntries(pessoas.map((p) => [p.id, p.acoes]));

describe("ListarPessoas", () => {
  it("o ADM recebe todas as pessoas, ativas e desativadas", async () => {
    const pessoas = await listar(DO_ADM);

    expect(ids(pessoas)).toEqual(ids(TODOS));
    expect(pessoas.find((p) => p.id === "saiu")).toMatchObject({
      nome: "Nome saiu",
      email: "saiu@rigonicontabil.local",
      papel: "funcionario",
      setor: "rh",
      desativado: true,
    });
  });

  it.each([
    [{ setor: "rh" }, ["lider-rh", "saiu"]],
    [{ situacao: "ativo" as const }, ["admin", "adm", "func-sn", "lider-rh"]],
    [{ situacao: "desativado" as const }, ["saiu"]],
    [{ setor: "rh", situacao: "ativo" as const }, ["lider-rh"]],
  ])("filtra por %j", async (filtro, esperados) => {
    expect(ids(await listar(DO_ADM, filtro))).toEqual(esperados);
  });

  it("entrega o termo à busca como um padrão por palavra", async () => {
    const { caso, buscas } = montar(DO_ADM);

    await caso.execute({ termo: "  José  SILVA " });
    await caso.execute({});

    expect(buscas).toEqual([["jose", "silva"], []]);
  });

  it("diz as ações do ADM sobre cada pessoa, pela matriz", async () => {
    expect(acoesPorId(await listar(DO_ADM))).toEqual({
      admin: [],
      adm: [],
      "func-sn": ["promover", "desativar", "mover"],
      "lider-rh": ["rebaixar", "desativar"],
      saiu: ["desativar", "reativar"],
    });
  });

  it("o Admin vê todas, mas só age dentro do ADM", async () => {
    const acoes = acoesPorId(await listar(ADMIN));

    expect(Object.keys(acoes)).toEqual(ids(TODOS));
    expect([acoes["func-sn"], acoes["lider-rh"], acoes.saiu]).toEqual([[], [], []]);
    expect(acoes.adm).toContain("promover");
  });

  it.each([
    ["sem sessão", null],
    ["Líder de outro Setor", LIDER_RH],
    ["Funcionário comum", FUNC_SN],
  ])("recusa %s sem consultar a lista", async (_nome, ator) => {
    const { caso, buscas } = montar(ator);

    const resultado = await caso.execute({});

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error.code).toBe("FORBIDDEN");
    expect(buscas).toEqual([]);
  });
});
