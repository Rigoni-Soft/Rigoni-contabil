import type { SessaoPort } from "@/modules/usuarios/application/ports/out/sessao.provider";
import type { UsuarioRepository } from "@/modules/usuarios/application/ports/out/usuario.repository";
import { ListarAcoesSobrePessoa } from "@/modules/usuarios/application/use-cases/listar-acoes-sobre-pessoa.use-case";
import { Usuario } from "@/modules/usuarios/domain/entities/usuario.entity";
import { ok } from "@/shared/kernel/result";

import { listarAcoesSobrePessoaAction } from "./acoes-sobre-pessoa.actions";

const ADM = "11111111-1111-4111-8111-111111111111";
const ALVO = "22222222-2222-4222-8222-222222222222";

let mockAtorId: string | null;

function mockPessoa(id: string, setor: string): Usuario {
  const resultado = Usuario.builder()
    .comId(id)
    .comNome("Pessoa de Teste")
    .comEmail(`${id}@rigonicontabil.local`)
    .comPapel("funcionario")
    .comSetor(setor)
    .comSenhaTrocadaEm("2026-01-01T00:00:00.000Z")
    .build();
  if (!resultado.ok) throw new Error("setup inválido");
  return resultado.value;
}

jest.mock("@/main/usuarios.factory", () => ({
  makeListarAcoesSobrePessoa: async () => {
    const pessoas = [mockPessoa(ADM, "administrativo"), mockPessoa(ALVO, "rh")];
    return new ListarAcoesSobrePessoa(
      { usuarioAtualId: async () => mockAtorId } as unknown as SessaoPort,
      {
        buscarPorId: async (id: string) => ok(pessoas.find((p) => p.id === id) ?? null),
        listarAtivos: async () => ok(pessoas),
      } as unknown as UsuarioRepository,
    );
  },
}));

describe("listarAcoesSobrePessoaAction (integração)", () => {
  beforeEach(() => {
    mockAtorId = ADM;
  });

  it("devolve VALIDATION_ERROR quando o id não é UUID", async () => {
    const resultado = await listarAcoesSobrePessoaAction({ usuarioId: "nao-uuid" });

    expect(!resultado.ok && resultado.error.code).toBe("VALIDATION_ERROR");
  });

  it("devolve as ações que a matriz permite", async () => {
    expect(await listarAcoesSobrePessoaAction({ usuarioId: ALVO })).toEqual({
      ok: true,
      data: ["promover", "desativar", "mover"],
    });
  });

  it("exige sessão", async () => {
    mockAtorId = null;

    const resultado = await listarAcoesSobrePessoaAction({ usuarioId: ALVO });

    expect(!resultado.ok && resultado.error.code).toBe("FORBIDDEN");
  });
});
