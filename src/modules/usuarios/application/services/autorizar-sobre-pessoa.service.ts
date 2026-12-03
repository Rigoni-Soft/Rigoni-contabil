import { usuarioParaMatriz } from "@/modules/usuarios/application/mappers/usuario-para-matriz.mapper";
import type { AlvoDaRecusaRepository } from "@/modules/usuarios/application/ports/out/alvo-da-recusa.repository";
import type { AuditoriaPort } from "@/modules/usuarios/application/ports/out/auditoria.provider";
import type { RegistroDeErrosPort } from "@/modules/usuarios/application/ports/out/registro-de-erros.provider";
import type { UsuarioRepository } from "@/modules/usuarios/application/ports/out/usuario.repository";
import { carregarAlvoDaMatriz } from "@/modules/usuarios/application/services/carregar-alvo-da-matriz.service";
import { registrarAuditoriaBestEffort } from "@/modules/usuarios/application/services/registrar-auditoria-best-effort.service";
import type { Usuario, UsuarioId } from "@/modules/usuarios/domain/entities/usuario.entity";
import {
  motivoDaRecusa,
  motivoDeAtorSemAlcance,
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
  alvosDaRecusa: AlvoDaRecusaRepository;
};

type Pedido = { ator: Usuario; acao: AcaoSobrePessoa; alvoId: string };
type Recusa = { ator: Usuario; acao: AcaoSobrePessoa; setor: string; alvo: string };

async function auditarRecusa(dependencias: Dependencias, { ator, acao, setor, alvo }: Recusa) {
  await registrarAuditoriaBestEffort(dependencias, {
    ator: ator.id,
    setor,
    acao: `usuario.${acao}`,
    alvo,
    resultado: "falha",
  });
}

async function identificarAlvoDaRecusa(
  { alvosDaRecusa, erros }: Dependencias,
  { ator, alvoId }: Pedido,
): Promise<{ setor: string; alvo: string }> {
  const encontrado = await alvosDaRecusa.buscarPorId(alvoId as UsuarioId);
  if (!encontrado.ok) {
    erros.registrar("Falha ao identificar o alvo da recusa:", encontrado.error.message);
  }
  if (encontrado.ok && encontrado.value) {
    return { setor: encontrado.value.setor.slug, alvo: encontrado.value.email };
  }
  return { setor: ator.setor.slug, alvo: alvoId };
}

async function recusarAlvoNaoEncontrado(
  dependencias: Dependencias,
  pedido: Pedido,
): Promise<AppError> {
  const { ator, acao } = pedido;
  const motivo = motivoDeAtorSemAlcance(usuarioParaMatriz(ator));
  if (!motivo) return new ValidationError("Usuário não encontrado.");
  const identificado = await identificarAlvoDaRecusa(dependencias, pedido);
  await auditarRecusa(dependencias, { ator, acao, ...identificado });
  return new ForbiddenError(motivo);
}

export async function autorizarSobrePessoa(
  dependencias: Dependencias,
  pedido: Pedido,
): Promise<Result<Usuario, AppError>> {
  const { ator, acao, alvoId } = pedido;
  const carregado = await carregarAlvoDaMatriz(dependencias.usuarios, alvoId);
  if (!carregado.ok) return carregado;
  if (!carregado.value) return err(await recusarAlvoNaoEncontrado(dependencias, pedido));
  const { alvo, naMatriz } = carregado.value;

  const motivo = motivoDaRecusa(usuarioParaMatriz(ator), acao, naMatriz);
  if (!motivo) return ok(alvo);

  await auditarRecusa(dependencias, { ator, acao, setor: alvo.setor.slug, alvo: alvo.email });
  return err(new ForbiddenError(motivo));
}

type RecusaSobrePessoa = { ator: Usuario; acao: AcaoSobrePessoa; alvo: Usuario };

export async function auditarRecusaSobre(
  dependencias: Dependencias,
  { ator, acao, alvo }: RecusaSobrePessoa,
): Promise<void> {
  await auditarRecusa(dependencias, { ator, acao, setor: alvo.setor.slug, alvo: alvo.email });
}

export async function rastrearRecusaDoBanco(
  dependencias: Dependencias,
  pedido: RecusaSobrePessoa,
  erro: AppError,
): Promise<void> {
  const semPermissao = erro instanceof ForbiddenError;
  if (!semPermissao && !(erro instanceof ValidationError)) return;
  if (semPermissao) {
    dependencias.erros.registrar("O banco recusou a ação sobre a pessoa:", erro.message);
  }
  await auditarRecusaSobre(dependencias, pedido);
}
