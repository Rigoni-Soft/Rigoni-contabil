import type { Usuario } from "@/modules/usuarios/domain/entities/usuario.entity";
import {
  ehUltimoDoAdm,
  type PessoaDaMatriz,
} from "@/modules/usuarios/domain/services/matriz-de-pessoas.service";

export function usuarioParaMatriz(usuario: Usuario): PessoaDaMatriz {
  return {
    id: usuario.id,
    papel: usuario.papel.valor,
    setor: usuario.setor.slug,
    desativado: usuario.estaDesativado(),
    desativacaoPendente: usuario.desativacaoPendente(),
  };
}

export function alvoDaMatriz(alvo: Usuario, ativos: Usuario[]): PessoaDaMatriz {
  const pessoas = ativos.map((usuario) => ({
    ...usuarioParaMatriz(usuario),
    senhaProvisoria: usuario.precisaTrocarSenha(),
  }));
  return { ...usuarioParaMatriz(alvo), ultimoDoAdm: ehUltimoDoAdm(alvo.id, pessoas) };
}
