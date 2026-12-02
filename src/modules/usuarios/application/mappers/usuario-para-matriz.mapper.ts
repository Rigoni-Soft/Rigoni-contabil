import type { Usuario } from "@/modules/usuarios/domain/entities/usuario.entity";
import type { PessoaDaMatriz } from "@/modules/usuarios/domain/services/matriz-de-pessoas.service";

export function usuarioParaMatriz(usuario: Usuario): PessoaDaMatriz {
  return {
    id: usuario.id,
    papel: usuario.papel.valor,
    setor: usuario.setor.slug,
    desativado: usuario.estaDesativado(),
    desativacaoPendente: usuario.desativacaoPendente(),
  };
}
