import type {
  AuditoriaPort,
  RegistrarAcaoAuditoria,
} from "@/modules/usuarios/application/ports/out/auditoria.provider";
import type { RegistroDeErrosPort } from "@/modules/usuarios/application/ports/out/registro-de-erros.provider";

export async function registrarAuditoriaBestEffort(
  { auditoria, erros }: { auditoria: AuditoriaPort; erros: RegistroDeErrosPort },
  registro: RegistrarAcaoAuditoria,
): Promise<void> {
  const registrado = await auditoria.registrar(registro);
  if (!registrado.ok) erros.registrar("Falha ao registrar auditoria:", registrado.error.message);
}
