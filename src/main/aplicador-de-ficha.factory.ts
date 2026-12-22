import "server-only";

import { createSupabaseAdmin } from "@/main/supabase-admin.factory";
import {
  clienteDaFichaDeAbertura,
  clienteDaFichaDeAlteracao,
  clienteDaFichaDeTransferencia,
} from "@/modules/clientes/application/mappers/cliente-da-ficha.mapper";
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

const MONTADORES: Readonly<Record<string, typeof clienteDaFichaDeAbertura | undefined>> = {
  abertura: clienteDaFichaDeAbertura,
  transferencia: clienteDaFichaDeTransferencia,
  alteracao: clienteDaFichaDeAlteracao,
};

type AplicadorEspecial = (
  ficha: FichaConcluidaDto,
) => Promise<Result<{ clienteId: string }, AppError>>;

export class AplicadorDeFichaNoClienteAdapter implements AplicadorDeFichaNoClientePort {
  private readonly especiais: Readonly<Record<string, AplicadorEspecial | undefined>> = {
    baixa: (ficha) => this.baixar(ficha),
  };

  constructor(
    private readonly fichas: FichaRepository,
    private readonly clientes: ClienteDaFichaRepository,
  ) {}

  async aplicar(ficha: FichaConcluidaDto): Promise<Result<{ clienteId: string }, AppError>> {
    const especial = this.especiais[ficha.tipo];
    if (especial) return especial(ficha);
    const montar = MONTADORES[ficha.tipo];
    if (!montar) {
      return err(new ConflictError("Este tipo de formulário ainda não se conclui."));
    }
    const lida = await this.fichas.buscarPorId(ficha.fichaId);
    if (!lida.ok) return lida;
    if (!lida.value) return err(new NotFoundError("Formulário não encontrado."));

    const dados = montar(lida.value.passos, ficha.cnpj, () => crypto.randomUUID());
    const origem = { fichaId: ficha.fichaId, atorId: ficha.atorId, passosLidos: lida.value.passos };
    if (ficha.tipo === "alteracao") {
      const { clienteId: doCliente } = lida.value;
      if (!doCliente) return err(new ConflictError("A Ficha de alteração não tem Cliente."));
      const alterado = await this.clientes.alterar(dados, origem);
      return alterado.ok ? ok({ clienteId: doCliente }) : alterado;
    }
    const clienteId = crypto.randomUUID();
    const gravado = await this.clientes.gravar(clienteId, dados, origem);
    return gravado.ok ? ok({ clienteId }) : gravado;
  }

  private async baixar(ficha: FichaConcluidaDto): Promise<Result<{ clienteId: string }, AppError>> {
    const lida = await this.fichas.buscarPorId(ficha.fichaId);
    if (!lida.ok) return lida;
    if (!lida.value) return err(new NotFoundError("Formulário não encontrado."));
    const { clienteId } = lida.value;
    if (!clienteId) return err(new ConflictError("A Ficha de baixa não tem Cliente."));
    const baixado = await this.clientes.baixar(ficha.cnpj, {
      fichaId: ficha.fichaId,
      atorId: ficha.atorId,
      passosLidos: lida.value.passos,
    });
    return baixado.ok ? ok({ clienteId }) : baixado;
  }
}

export function makeAplicadorDeFichaNoCliente(): AplicadorDeFichaNoClientePort {
  const admin = createSupabaseAdmin();
  return new AplicadorDeFichaNoClienteAdapter(
    new SupabaseFichaRepository(admin),
    new SupabaseClienteDaFichaRepository(admin),
  );
}
