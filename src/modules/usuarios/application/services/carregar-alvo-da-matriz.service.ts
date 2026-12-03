import { alvoDaMatriz } from "@/modules/usuarios/application/mappers/usuario-para-matriz.mapper";
import type { UsuarioRepository } from "@/modules/usuarios/application/ports/out/usuario.repository";
import type { Usuario, UsuarioId } from "@/modules/usuarios/domain/entities/usuario.entity";
import type { PessoaDaMatriz } from "@/modules/usuarios/domain/services/matriz-de-pessoas.service";
import type { AppError } from "@/shared/errors/app.error";
import { ok, type Result } from "@/shared/kernel/result";

export async function carregarAlvoDaMatriz(
  usuarios: UsuarioRepository,
  alvoId: string,
): Promise<Result<{ alvo: Usuario; naMatriz: PessoaDaMatriz } | null, AppError>> {
  const alvo = await usuarios.buscarPorId(alvoId as UsuarioId);
  if (!alvo.ok) return alvo;
  if (!alvo.value) return ok(null);
  const ativos = await usuarios.listarAtivos();
  if (!ativos.ok) return ativos;
  return ok({ alvo: alvo.value, naMatriz: alvoDaMatriz(alvo.value, ativos.value) });
}
