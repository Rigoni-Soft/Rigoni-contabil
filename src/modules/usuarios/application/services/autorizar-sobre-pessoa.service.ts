import { usuarioParaMatriz } from "@/modules/usuarios/application/mappers/usuario-para-matriz.mapper";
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

export type AlvosSemRls = Pick<UsuarioRepository, "buscarPorId">;

type Dependencias = {
  usuarios: UsuarioRepository;
  auditoria: AuditoriaPort;
  erros: RegistroDeErrosPort;
  alvosSemRls: AlvosSemRls;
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

// Só no caminho da recusa: quem não enxerga o alvo não recebe nada dele de volta, só o Registro.
async function identificarAlvo(
  { alvosSemRls, erros }: Dependencias,
  { ator, alvoId }: Pedido,
): Promise<{ setor: string; alvo: string }> {
  const encontrado = await alvosSemRls.buscarPorId(alvoId as UsuarioId);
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
  const identificado = await identificarAlvo(dependencias, pedido);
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

// A aplicação autorizou e o banco recusou (corrida ou divergência da matriz): deixa rastro.
export async function rastrearRecusaDoBanco(
  dependencias: Dependencias,
  { ator, acao, alvo }: { ator: Usuario; acao: AcaoSobrePessoa; alvo: Usuario },
  erro: AppError,
): Promise<void> {
  if (!(erro instanceof ForbiddenError)) return;
  dependencias.erros.registrar("O banco recusou a ação sobre a pessoa:", erro.message);
  await auditarRecusa(dependencias, { ator, acao, setor: alvo.setor.slug, alvo: alvo.email });
}
