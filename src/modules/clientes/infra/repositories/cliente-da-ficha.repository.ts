import type { SupabaseClient } from "@supabase/supabase-js";

import type { DadosDoClienteDaFicha } from "@/modules/clientes/application/dtos/dados-do-cliente-da-ficha.dto";
import type { ClienteDaFichaRepository } from "@/modules/clientes/application/ports/out/cliente-da-ficha.repository";
import { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ResultadoIncertoError } from "@/shared/errors/resultado-incerto.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok, type Result } from "@/shared/kernel/result";

class PersistenciaError extends AppError {
  readonly code = "PERSISTENCIA_ERROR";
}

const PG_VIOLACAO_DE_UNICIDADE = "23505";
const PG_SEM_PERMISSAO = "42501";

const semDesfechoConhecido = (status: number) => status === 0 || status >= 502;

export class SupabaseClienteDaFichaRepository implements ClienteDaFichaRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async gravar(id: string, dados: DadosDoClienteDaFicha): Promise<Result<void, AppError>> {
    const { error, status } = await this.supabase.rpc("gravar_cliente_da_ficha", {
      p_id: id,
      p_dados: dados,
    });
    if (!error) return ok(undefined);
    if (error.code === PG_SEM_PERMISSAO) {
      return err(new ForbiddenError("Só o Societário cria Cliente pela Ficha."));
    }
    if (error.code === PG_VIOLACAO_DE_UNICIDADE && error.message.includes("clientes_cnpj_key")) {
      const mensagem = "CNPJ já cadastrado para outro Cliente.";
      return err(new ValidationError(mensagem, { cnpj: [mensagem] }));
    }
    if (semDesfechoConhecido(status)) {
      return err(new ResultadoIncertoError("Não foi possível confirmar o cadastro do Cliente."));
    }
    return err(new PersistenciaError("Não foi possível salvar o Cliente. Tente novamente."));
  }
}
