import type {
  MarcarProvidenciaDaFichaInput,
  MarcarProvidenciaDaFichaPort,
  MarcarProvidenciaDoClienteInput,
  MarcarProvidenciaDoClientePort,
} from "@/modules/fichas/application/ports/in/marcar-providencia.provider";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import type { ProvidenciaRepository } from "@/modules/fichas/application/ports/out/providencia.repository";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import { validarMarca } from "@/modules/fichas/domain/services/providencias-da-ficha.service";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import type { ValorDaProvidencia } from "@/shared/kernel/catalogo-de-providencias";
import { err, type Result } from "@/shared/kernel/result";

const SO_O_SOCIETARIO = "Só o Societário marca providências.";

const vazioParaNulo = (texto: string | null) => (texto?.trim() ? texto.trim() : null);

function marcaLimpa<T extends MarcarProvidenciaDaFichaInput | MarcarProvidenciaDoClienteInput>(
  input: T,
) {
  return {
    chave: input.chave,
    estado: input.estado,
    data: vazioParaNulo(input.data),
    observacao: vazioParaNulo(input.observacao),
    valor: vazioParaNulo(input.valor),
    setorDoAcesso: vazioParaNulo(input.setorDoAcesso),
    responsavel: vazioParaNulo(input.responsavel),
  };
}

export class MarcarProvidenciaDaFicha implements MarcarProvidenciaDaFichaPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly fichas: FichaRepository,
    private readonly providencias: ProvidenciaRepository,
  ) {}

  async execute(input: MarcarProvidenciaDaFichaInput): Promise<Result<void, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "marcar_providencia")) {
      return err(new ForbiddenError(SO_O_SOCIETARIO));
    }
    const ficha = await this.fichas.buscarPorId(input.fichaId);
    if (!ficha.ok) return ficha;
    if (!ficha.value) return err(new NotFoundError("Formulário não encontrado."));
    const aceita = ficha.value.aceitaProvidencias();
    if (!aceita.ok) return aceita;

    const marca = marcaLimpa(input);
    const lidas = await this.providencias.lerDaFicha(input.fichaId);
    if (!lidas.ok) return lidas;
    const modelo = lidas.value.catalogo.find((item) => item.chave === input.chave);
    if (!modelo) return err(new NotFoundError("Providência não encontrada neste formulário."));

    const problema = validarMarca(modelo, marca);
    if (problema) return err(new ValidationError(problema));
    return this.providencias.marcarNaFicha(input.fichaId, marca);
  }
}

export class MarcarProvidenciaDoCliente implements MarcarProvidenciaDoClientePort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly providencias: ProvidenciaRepository,
  ) {}

  async execute(input: MarcarProvidenciaDoClienteInput): Promise<Result<void, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "marcar_providencia")) {
      return err(new ForbiddenError(SO_O_SOCIETARIO));
    }
    const lidas = await this.providencias.listarDoCliente(input.clienteId);
    if (!lidas.ok) return lidas;
    const existente = lidas.value.find((item) => item.chave === input.chave);
    if (!existente) return err(new NotFoundError("Providência não encontrada neste Cliente."));

    const marca = marcaLimpa(input);
    const problema = validarMarca(
      {
        valor: existente.tipoDeValor as ValorDaProvidencia | null,
        acessoAPortal: existente.acessoAPortal,
      },
      marca,
    );
    if (problema) return err(new ValidationError(problema));
    return this.providencias.marcarNoCliente(input.clienteId, marca);
  }
}
