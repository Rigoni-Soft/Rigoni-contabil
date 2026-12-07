import type { DesativacaoPort } from "@/modules/usuarios/application/ports/out/desativacao.provider";
import type { SessaoPort } from "@/modules/usuarios/application/ports/out/sessao.provider";
import type { UsuarioRepository } from "@/modules/usuarios/application/ports/out/usuario.repository";
import { Usuario } from "@/modules/usuarios/domain/entities/usuario.entity";
import { ok } from "@/shared/kernel/result";

import { ContarTrabalhoDaPessoa } from "./contar-trabalho-da-pessoa.use-case";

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

const DO_ADM = usuario("adm", "funcionario", "administrativo");
const ALVO = usuario("alvo", "funcionario", "rh");
const CONTAGENS = { clientesSoltos: 3, atendimentosDevolvidos: 1 };

function montar(ator: Usuario) {
  const contados: string[] = [];
  const sessao = { usuarioAtualId: async () => ator.id } as unknown as SessaoPort;
  const usuarios = {
    buscarPorId: async (id: string) => ok([ator, ALVO].find((u) => u.id === id) ?? null),
    listarAtivos: async () => ok([ator, ALVO]),
  } as unknown as UsuarioRepository;
  const desativacao = {
    contarTrabalho: async (id: string) => {
      contados.push(id);
      return ok(CONTAGENS);
    },
  } as unknown as DesativacaoPort;
  return { caso: new ContarTrabalhoDaPessoa(sessao, usuarios, desativacao), contados };
}

describe("ContarTrabalhoDaPessoa", () => {
  it("quem pode desativar a pessoa recebe as contagens", async () => {
    const { caso, contados } = montar(DO_ADM);

    expect(await caso.execute({ usuarioId: "alvo" })).toEqual(ok(CONTAGENS));
    expect(contados).toEqual(["alvo"]);
  });

  it("recusa quem a matriz não deixa desativar, sem contar", async () => {
    const { caso, contados } = montar(usuario("lider", "lider_setor", "rh"));

    const resultado = await caso.execute({ usuarioId: "alvo" });

    expect(!resultado.ok && resultado.error.code).toBe("FORBIDDEN");
    expect(contados).toEqual([]);
  });

  it("pessoa inexistente é erro de validação", async () => {
    const resultado = await montar(DO_ADM).caso.execute({ usuarioId: "sumiu" });

    expect(!resultado.ok && resultado.error.code).toBe("VALIDATION_ERROR");
  });
});
