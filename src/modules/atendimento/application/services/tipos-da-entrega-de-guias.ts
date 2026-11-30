import {
  falha,
  noSetor,
  type Andamento,
} from "@/modules/atendimento/application/jobs/alertas-da-rodada";
import { type GuiaAtribuida } from "@/modules/atendimento/application/jobs/atribuir-guias-parcelamento";
import type { ClienteCnpjPort } from "@/modules/atendimento/application/ports/out/cliente-cnpj.provider";
import { type DestinoDeEnvio } from "@/modules/atendimento/application/ports/out/destinos-de-envio.provider";
import type { EnvioMensagemPort } from "@/modules/atendimento/application/ports/out/envio-mensagem.provider";
import type { ParcelamentoDoCliente } from "@/modules/atendimento/application/ports/out/parcelamentos-do-cliente.provider";
import type { AppError } from "@/shared/errors/app.error";
import { type Result } from "@/shared/kernel/result";
import type { SetorSlug } from "@/shared/kernel/setores";

export type FinanceiroDoEscritorio = {
  envio: EnvioMensagemPort;
  cnpjs: ClienteCnpjPort;
  telefone: string | null;
};

export type DestinosDoCliente = (setor: SetorSlug) => Promise<Result<DestinoDeEnvio[], AppError>>;

export type Triagem = {
  entregaveis: Set<string>;
  falhas: Map<SetorSlug, AppError>;
  /** Slug → nome dos Setores, para a mensagem das ocorrências. */
  rotulos: Record<string, string>;
};

export const TEMPLATE_GUIA_INTERNA = "envio_guia_parcelamento_interno";

export const IDIOMA_DO_TEMPLATE = "pt_BR";

export const leituraFalhou = (parcelamento: ParcelamentoDoCliente, falhas: Triagem["falhas"]) =>
  !parcelamento.interno && falhas.has(parcelamento.setor);

export function registrar(
  { entregaveis, falhas }: Triagem,
  { id, setor }: ParcelamentoDoCliente,
  temParaQuemEnviar: Result<boolean, AppError>,
) {
  if (!temParaQuemEnviar.ok) {
    falhas.set(setor, temParaQuemEnviar.error);
    return;
  }
  if (temParaQuemEnviar.value) entregaveis.add(id);
}

export const ocorrenciasDeLeitura = (
  descricao: string,
  falhas: Triagem["falhas"],
  pendentes: ParcelamentoDoCliente[],
) =>
  [...falhas]
    .filter(([setor]) => pendentes.some((p) => p.setor === setor))
    .flatMap(([setor, erro]) => noSetor(falha(`${descricao}: ${erro.message}`), setor).ocorrencias);

export type GuiaAEntregar = GuiaAtribuida & { restantesDepois: number };

export type EntregaDeGuia = { andamento: Andamento; descontou: boolean; completa: boolean };
