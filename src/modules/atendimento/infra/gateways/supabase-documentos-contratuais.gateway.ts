import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  DocumentoContratual,
  DocumentosContratuaisPort,
} from "@/modules/atendimento/application/ports/out/documentos-contratuais.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ServicoExternoError } from "@/shared/errors/servico-externo.error";
import { bucketDoDocumento } from "@/shared/kernel/bucket-do-documento";
import { err, ok, type Result } from "@/shared/kernel/result";

const VALIDADE_LINK_SEGUNDOS = 300;

export class SupabaseDocumentosContratuaisGateway implements DocumentosContratuaisPort {
  constructor(private readonly supabaseAdmin: SupabaseClient) {}

  async listar(clienteId: string): Promise<Result<DocumentoContratual[], AppError>> {
    const [cliente, alteracoes] = await Promise.all([
      this.supabaseAdmin
        .from("clientes")
        .select("contrato_social_caminho")
        .eq("id", clienteId)
        .maybeSingle(),
      this.supabaseAdmin
        .from("cliente_alteracoes_contratuais")
        .select("numero, data, caminho:arquivo_caminho")
        .eq("cliente_id", clienteId)
        .order("numero", { ascending: false }),
    ]);
    if (cliente.error || alteracoes.error) {
      return err(new ServicoExternoError("Falha ao consultar os documentos do cliente."));
    }

    const documentos: DocumentoContratual[] = [];
    const contrato = cliente.data?.contrato_social_caminho as string | null | undefined;
    if (contrato)
      documentos.push({ tipo: "contrato", numero: null, data: null, caminho: contrato });
    const linhas = alteracoes.data as Omit<DocumentoContratual, "tipo">[];
    documentos.push(...linhas.map((a) => ({ tipo: "alteracao" as const, ...a })));
    return ok(documentos);
  }

  async linkTemporario(caminho: string): Promise<Result<string, AppError>> {
    const { data, error } = await this.supabaseAdmin.storage
      .from(bucketDoDocumento(caminho))
      .createSignedUrl(caminho, VALIDADE_LINK_SEGUNDOS);
    if (error || !data) return err(new ServicoExternoError("Falha ao gerar o link do documento."));
    return ok(data.signedUrl);
  }
}
