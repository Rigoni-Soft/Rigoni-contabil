import { z } from "zod";

import { hojeIso } from "@/shared/kernel/mes-atual";
import { ERRO_NUMERO_INVALIDO, erroDeFormato } from "@/shared/kernel/numero-alteracao";

const TIPOS_DOCUMENTO_ACEITOS = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

const arquivoDocumento = (mensagem: string) =>
  z
    .instanceof(File, { message: mensagem })
    .refine(
      (arquivo) => TIPOS_DOCUMENTO_ACEITOS.includes(arquivo.type),
      "Envie um arquivo PDF ou DOCX",
    );

const ERRO_DATA_FUTURA = "A data da alteração não pode ser futura.";

const dataNaoFutura = z.iso
  .date({ error: (i) => (i.input === "" ? "Data obrigatória" : "Data inválida") })
  .refine((data) => data <= hojeIso(), ERRO_DATA_FUTURA);

const LIMITE_DO_ARQUIVO_DA_ALTERACAO_EM_BYTES = 4 * 1024 * 1024;
const ERRO_ARQUIVO_GRANDE = "O arquivo passa de 4 MB. Envie um arquivo menor.";

export const anexarAlteracaoContratualSchema = z.object({
  clienteId: z.guid(),
  numero: z
    .number({ error: "Nº obrigatório" })
    .refine((n) => !erroDeFormato(n), ERRO_NUMERO_INVALIDO),
  data: dataNaoFutura,
  arquivo: arquivoDocumento("Arquivo obrigatório").refine(
    (arquivo) => arquivo.size <= LIMITE_DO_ARQUIVO_DA_ALTERACAO_EM_BYTES,
    ERRO_ARQUIVO_GRANDE,
  ),
});
