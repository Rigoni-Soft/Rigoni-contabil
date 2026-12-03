import {
  alvoDaMatriz,
  usuarioParaMatriz,
} from "@/modules/usuarios/application/mappers/usuario-para-matriz.mapper";
import type { AuditoriaPort } from "@/modules/usuarios/application/ports/out/auditoria.provider";
import type { RegistroDeErrosPort } from "@/modules/usuarios/application/ports/out/registro-de-erros.provider";
import type { UsuarioRepository } from "@/modules/usuarios/application/ports/out/usuario.repository";
import type { Usuario, UsuarioId } from "@/modules/usuarios/domain/entities/usuario.entity";
import {
  motivoDaRecusa,
  motivoDeAlvoInvisivel,
  type AcaoSobrePessoa,
} from "@/modules/usuarios/domain/services/matriz-de-pessoas.service";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok, type Result } from "@/shared/kernel/result";

type Dependencias = {
  usuarios: UsuarioRepository;
  auditoria: AuditoriaPort;
  erros: RegistroDeErrosPort;
};

type Pedido = { ator: Usuario; acao: AcaoSobrePessoa; alvoId: string };
type Recusa = { ator: Usuario; acao: AcaoSobrePessoa; setor: string; alvo: string };

async function auditarRecusa(
  { auditoria, erros }: Dependencias,
  { ator, acao, setor, alvo }: Recusa,
) {
  const registrado = await auditoria.registrar({
    ator: ator.id,
    setor,
    acao: `usuario.${acao}`,
    alvo,
    resultado: "falha",
  });
  if (!registrado.ok) erros.registrar("Falha ao registrar auditoria:", registrado.error.message);
}

async function recusarAlvoNaoEncontrado(
  dependencias: Dependencias,
  { ator, acao, alvoId }: Pedido,
): Promise<AppError> {
  const motivo = motivoDeAlvoInvisivel(usuarioParaMatriz(ator));
  if (!motivo) return new ValidationError("Usuário não encontrado.");
  await auditarRecusa(dependencias, { ator, acao, setor: ator.setor.slug, alvo: alvoId });
  return new ForbiddenError(motivo);
}

export async function autorizarSobrePessoa(
  dependencias: Dependencias,
  pedido: Pedido,
): Promise<Result<Usuario, AppError>> {
  const { ator, acao, alvoId } = pedido;
  const alvo = await dependencias.usuarios.buscarPorId(alvoId as UsuarioId);
  if (!alvo.ok) return alvo;
  if (!alvo.value) return err(await recusarAlvoNaoEncontrado(dependencias, pedido));
  const ativos = await dependencias.usuarios.listarAtivos();
  if (!ativos.ok) return ativos;

  const motivo = motivoDaRecusa(
    usuarioParaMatriz(ator),
    acao,
    alvoDaMatriz(alvo.value, ativos.value),
  );
  if (!motivo) return ok(alvo.value);

  const { setor, email } = alvo.value;
  await auditarRecusa(dependencias, { ator, acao, setor: setor.slug, alvo: email });
  return err(new ForbiddenError(motivo));
}
