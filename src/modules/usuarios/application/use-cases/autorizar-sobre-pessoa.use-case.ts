import { usuarioParaMatriz } from "@/modules/usuarios/application/mappers/usuario-para-matriz.mapper";
import type { AuditoriaPort } from "@/modules/usuarios/application/ports/out/auditoria.provider";
import type { RegistroDeErrosPort } from "@/modules/usuarios/application/ports/out/registro-de-erros.provider";
import type { UsuarioRepository } from "@/modules/usuarios/application/ports/out/usuario.repository";
import type { Usuario } from "@/modules/usuarios/domain/entities/usuario.entity";
import {
  ehUltimoDoAdm,
  motivoDaRecusa,
  type AcaoSobrePessoa,
} from "@/modules/usuarios/domain/services/matriz-de-pessoas.service";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { err, ok, type Result } from "@/shared/kernel/result";

type Dependencias = {
  usuarios: UsuarioRepository;
  auditoria: AuditoriaPort;
  erros: RegistroDeErrosPort;
};

// Pergunta à matriz sobre uma pessoa que já existe; a recusa fica registrada na auditoria.
export async function autorizarSobrePessoa(
  { usuarios, auditoria, erros }: Dependencias,
  { ator, acao, alvo }: { ator: Usuario; acao: AcaoSobrePessoa; alvo: Usuario },
): Promise<Result<void, AppError>> {
  const ativos = await usuarios.listarAtivos();
  if (!ativos.ok) return ativos;

  const motivo = motivoDaRecusa(usuarioParaMatriz(ator), acao, {
    ...usuarioParaMatriz(alvo),
    ultimoDoAdm: ehUltimoDoAdm(alvo.id, ativos.value.map(usuarioParaMatriz)),
  });
  if (!motivo) return ok(undefined);

  const registrado = await auditoria.registrar({
    ator: ator.id,
    setor: alvo.setor.slug,
    acao: `usuario.${acao}`,
    alvo: alvo.email,
    resultado: "falha",
  });
  if (!registrado.ok) erros.registrar("Falha ao registrar auditoria:", registrado.error.message);
  return err(new ForbiddenError(motivo));
}
