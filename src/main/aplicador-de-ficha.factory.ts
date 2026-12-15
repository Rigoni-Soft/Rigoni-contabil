import "server-only";

import { createSupabaseAdmin } from "@/main/supabase-admin.factory";
import { clienteDaFichaDeAbertura } from "@/modules/clientes/application/mappers/cliente-da-ficha.mapper";
import type { ClienteDaFichaRepository } from "@/modules/clientes/application/ports/out/cliente-da-ficha.repository";
import { SupabaseClienteDaFichaRepository } from "@/modules/clientes/infra/repositories/cliente-da-ficha.repository";
import type {
  AplicadorDeFichaNoClientePort,
  FichaConcluidaDto,
} from "@/modules/fichas/application/ports/out/aplicador-de-ficha-no-cliente.provider";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import { SupabaseFichaRepository } from "@/modules/fichas/infra/repositories/ficha.repository";
import type { AppError } from "@/shared/errors/app.error";
import { ConflictError } from "@/shared/errors/conflict.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { err, ok, type Result } from "@/shared/kernel/result";

export class AplicadorDeFichaNoClienteAdapter implements AplicadorDeFichaNoClientePort {
  constructor(
    private readonly fichas: FichaRepository,
    private readonly clientes: ClienteDaFichaRepository,
  ) {}

  async aplicar(ficha: FichaConcluidaDto): Promise<Result<{ clienteId: string }, AppError>> {
    if (ficha.tipo !== "abertura") {
      return err(new ConflictError("Este tipo de formulário ainda não se conclui."));
    }
    const lida = await this.fichas.buscarPorId(ficha.fichaId);
    if (!lida.ok) return lida;
    if (!lida.value) return err(new NotFoundError("Formulário não encontrado."));

    const clienteId = crypto.randomUUID();
    const gravado = await this.clientes.gravar(
      clienteId,
      clienteDaFichaDeAbertura(lida.value.passos, ficha.cnpj, () => crypto.randomUUID()),
      { fichaId: ficha.fichaId, atorId: ficha.atorId, passosLidos: lida.value.passos },
    );
    return gravado.ok ? ok({ clienteId }) : gravado;
  }
}

export function makeAplicadorDeFichaNoCliente(): AplicadorDeFichaNoClientePort {
  const admin = createSupabaseAdmin();
  return new AplicadorDeFichaNoClienteAdapter(
    new SupabaseFichaRepository(admin),
    new SupabaseClienteDaFichaRepository(admin),
  );
}
