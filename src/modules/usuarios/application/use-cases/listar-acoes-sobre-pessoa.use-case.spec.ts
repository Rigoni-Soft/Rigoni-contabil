import type { SessaoPort } from "@/modules/usuarios/application/ports/out/sessao.provider";
import type { UsuarioRepository } from "@/modules/usuarios/application/ports/out/usuario.repository";
import { Usuario, type UsuarioId } from "@/modules/usuarios/domain/entities/usuario.entity";
import { ok } from "@/shared/kernel/result";

import { ListarAcoesSobrePessoa } from "./listar-acoes-sobre-pessoa.use-case";

function usuario(id: string, papel: string, setor: string): Usuario {
  const resultado = Usuario.builder()
    .comId(id)
    .comNome(`Nome ${id}`)
    .comEmail(`${id}@rigonicontabil.local`)
    .comPapel(papel)
    .comSetor(setor)
    .comSenhaTrocadaEm("2026-01-01T00:00:00.000Z")
    .build();
  if (!resultado.ok) throw new Error("setup inválido");
  return resultado.value;
}

const PERFIS = [
  usuario("adm", "funcionario", "administrativo"),
  usuario("lider-rh", "lider_setor", "rh"),
  usuario("func-rh", "funcionario", "rh"),
];

function montar(atorId: string | null) {
  const sessao = { usuarioAtualId: async () => atorId } as unknown as SessaoPort;
  const usuarios = {
    buscarPorId: async (id: UsuarioId) => ok(PERFIS.find((p) => p.id === id) ?? null),
    listarAtivos: async () => ok(PERFIS),
  } as unknown as UsuarioRepository;
  return new ListarAcoesSobrePessoa(sessao, usuarios);
}

describe("ListarAcoesSobrePessoa", () => {
  it.each([
    ["adm", ["promover", "desativar", "mover"]],
    ["lider-rh", []],
  ])("devolve a %s o que a matriz permite sobre a pessoa", async (ator, esperado) => {
    const resultado = await montar(ator).execute({ usuarioId: "func-rh" });

    expect(resultado.ok && resultado.value).toEqual(esperado);
  });

  it("recusa sem sessão", async () => {
    const resultado = await montar(null).execute({ usuarioId: "func-rh" });

    expect(!resultado.ok && resultado.error.code).toBe("FORBIDDEN");
  });

  it("avisa quando a pessoa não existe", async () => {
    const resultado = await montar("adm").execute({ usuarioId: "fantasma" });

    expect(!resultado.ok && resultado.error.code).toBe("VALIDATION_ERROR");
  });
});
