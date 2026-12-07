import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type {
  DadosDoCliente,
  DadosDoClienteDto,
  DadosDoClienteRepository,
} from "@/modules/clientes/application/ports/out/dados-do-cliente.repository";
import type { RegistroDeErrosPort } from "@/modules/clientes/application/ports/out/registro-de-erros.provider";
import { ConsoleRegistroDeErrosGateway } from "@/modules/clientes/infra/gateways/console-registro-de-erros.gateway";
import {
  contatoDoRow,
  contatoRowSchema,
  EMBED_CONTATOS,
} from "@/modules/clientes/infra/mappers/contato-row.mapper";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok, type Result } from "@/shared/kernel/result";

const PG_SEM_PERMISSAO = "42501";
const PG_VIOLACAO_DE_UNICIDADE = "23505";
const PG_NAO_ENCONTRADO = "P0002";

const dadosRowSchema = z.object({
  id: z.string(),
  empresa: z.string(),
  cnpj: z.string(),
  regime: z.string(),
  email: z.string().nullable(),
  cliente_contatos: z.array(contatoRowSchema),
});

export class SupabaseDadosDoClienteRepository implements DadosDoClienteRepository {
  constructor(
    private readonly supabase: SupabaseClient,
    private readonly erros: RegistroDeErrosPort = new ConsoleRegistroDeErrosGateway(),
  ) {}

  async buscar(clienteId: string): Promise<Result<DadosDoClienteDto | null, AppError>> {
    const { data, error } = await this.supabase
      .from("clientes_basico")
      .select(`id, empresa, cnpj, regime, email, ${EMBED_CONTATOS}`)
      .eq("id", clienteId)
      .order("criado_em", { referencedTable: "cliente_contatos" })
      .maybeSingle();
    if (!error && !data) return ok(null);
    const lido = dadosRowSchema.safeParse(data);
    if (error || !lido.success) {
      this.erros.registrar("Falha ao ler os dados do Cliente:", error?.message ?? "formato");
      return err(new PersistenciaError("Não foi possível carregar os dados do Cliente."));
    }
    const { cliente_contatos: contatos, ...dados } = lido.data;
    return ok({ ...dados, contatos: contatos.map(contatoDoRow) });
  }

  async editar(clienteId: string, dados: DadosDoCliente): Promise<Result<void, AppError>> {
    const { error } = await this.supabase.rpc("editar_dados_do_cliente", {
      p_cliente_id: clienteId,
      p_empresa: dados.empresa,
      p_cnpj: dados.cnpj,
      p_email: dados.email,
    });
    if (!error) return ok(undefined);
    if (error.code === PG_SEM_PERMISSAO) return err(new ForbiddenError(error.message));
    if (error.code === PG_NAO_ENCONTRADO) return err(new NotFoundError("Cliente não encontrado."));
    if (error.code === PG_VIOLACAO_DE_UNICIDADE && error.message.includes("clientes_cnpj_key")) {
      return err(
        new ValidationError("CNPJ já cadastrado para outro Cliente.", {
          cnpj: ["CNPJ já cadastrado para outro Cliente."],
        }),
      );
    }
    this.erros.registrar("Falha ao editar os dados do Cliente:", error.message);
    return err(
      new PersistenciaError("Não foi possível salvar os dados do Cliente. Tente novamente."),
    );
  }
}
