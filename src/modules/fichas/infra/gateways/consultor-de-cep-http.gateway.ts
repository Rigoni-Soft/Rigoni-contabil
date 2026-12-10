import { z } from "zod";

import type { EnderecoPorCepDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { ConsultorDeCepPort } from "@/modules/fichas/application/ports/out/consultor-de-cep.provider";
import type { AppError } from "@/shared/errors/app.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ServicoExternoError } from "@/shared/errors/servico-externo.error";
import { err, ok, type Result } from "@/shared/kernel/result";

const TIMEOUT_MS = 5_000;
const MENSAGEM_DE_FALHA = "Não foi possível consultar o CEP agora. Preencha o endereço à mão.";

const principalSchema = z.object({
  cep: z.string(),
  street: z.string().nullish(),
  neighborhood: z.string().nullish(),
  city: z.string(),
  state: z.string(),
});

const reservaSchema = z.union([
  z.object({ erro: z.literal(true) }),
  z.object({
    cep: z.string(),
    logradouro: z.string().nullish(),
    bairro: z.string().nullish(),
    localidade: z.string(),
    uf: z.string(),
  }),
]);

type Resposta = Result<EnderecoPorCepDto, AppError>;

export class ConsultorDeCepHttpGateway implements ConsultorDeCepPort {
  constructor(
    private readonly principal: string,
    private readonly reserva: string,
    private readonly http: typeof fetch = fetch,
  ) {}

  async consultar(cep: string): Promise<Result<EnderecoPorCepDto, AppError>> {
    const primeira = await this.pelaPrincipal(cep);
    if (primeira.ok || primeira.error instanceof NotFoundError) return primeira;
    const segunda = await this.pelaReserva(cep);
    return segunda.ok || segunda.error instanceof NotFoundError ? segunda : primeira;
  }

  private async pelaPrincipal(cep: string): Promise<Resposta> {
    try {
      const resposta = await this.http(`${this.principal}/${cep}`, {
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (resposta.status === 404) return err(new NotFoundError("CEP não encontrado."));
      if (!resposta.ok) return err(new ServicoExternoError(MENSAGEM_DE_FALHA));
      const dados = principalSchema.safeParse(await resposta.json());
      if (!dados.success) return err(new ServicoExternoError(MENSAGEM_DE_FALHA));
      return ok({
        cep,
        logradouro: dados.data.street ?? "",
        bairro: dados.data.neighborhood ?? "",
        cidade: dados.data.city,
        uf: dados.data.state,
      });
    } catch {
      return err(new ServicoExternoError(MENSAGEM_DE_FALHA));
    }
  }

  private async pelaReserva(cep: string): Promise<Resposta> {
    try {
      const resposta = await this.http(`${this.reserva}/${cep}/json/`, {
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!resposta.ok) return err(new ServicoExternoError(MENSAGEM_DE_FALHA));
      const dados = reservaSchema.safeParse(await resposta.json());
      if (!dados.success) return err(new ServicoExternoError(MENSAGEM_DE_FALHA));
      if ("erro" in dados.data) return err(new NotFoundError("CEP não encontrado."));
      return ok({
        cep,
        logradouro: dados.data.logradouro ?? "",
        bairro: dados.data.bairro ?? "",
        cidade: dados.data.localidade,
        uf: dados.data.uf,
      });
    } catch {
      return err(new ServicoExternoError(MENSAGEM_DE_FALHA));
    }
  }
}
