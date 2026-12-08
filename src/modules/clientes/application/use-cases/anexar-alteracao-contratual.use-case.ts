import type {
  AnexarAlteracaoContratualInput,
  AnexarAlteracaoContratualPort,
} from "@/modules/clientes/application/ports/in/anexar-alteracao-contratual.provider";
import type { ArquivoStoragePort } from "@/modules/clientes/application/ports/out/arquivo-storage.provider";
import type { ClienteRepository } from "@/modules/clientes/application/ports/out/cliente.repository";
import type { RegistroDeErrosPort } from "@/modules/clientes/application/ports/out/registro-de-erros.provider";
import type { SessaoPort } from "@/modules/clientes/application/ports/out/sessao.provider";
import { AlteracaoContratual } from "@/modules/clientes/domain/value-objects/alteracao-contratual.vo";
import type { AppError } from "@/shared/errors/app.error";
import { EstadoInconsistenteError } from "@/shared/errors/estado-inconsistente.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ResultadoIncertoError } from "@/shared/errors/resultado-incerto.error";
import { podeAnexarAlteracaoContratual } from "@/shared/kernel/papeis";
import { err, ok, type Result } from "@/shared/kernel/result";

export class AnexarAlteracaoContratual implements AnexarAlteracaoContratualPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly clientes: ClienteRepository,
    private readonly storage: ArquivoStoragePort,
    private readonly erros: RegistroDeErrosPort,
  ) {}

  async execute(input: AnexarAlteracaoContratualInput): Promise<Result<void, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !podeAnexarAlteracaoContratual(ator.papel, ator.setor)) {
      return err(new ForbiddenError("Só o Admin e o ADM anexam alteração contratual."));
    }

    const nome = input.arquivo.name.replaceAll("\\", "_");
    const caminho = `${input.clienteId}/alteracoes-contratuais/${input.numero}-${nome}`;
    const alteracao = AlteracaoContratual.criar(input.numero, input.data, caminho);
    if (!alteracao.ok) return alteracao;

    const enviado = await this.storage.enviar(caminho, input.arquivo);
    if (!enviado.ok) return enviado;

    const salvo = await this.clientes.anexarAlteracaoContratual(input.clienteId, alteracao.value);
    if (salvo.ok) return salvo;
    if (salvo.error instanceof ResultadoIncertoError) {
      return this.reconciliar(input.clienteId, alteracao.value);
    }
    return this.desfazerUpload(input.clienteId, caminho, salvo.error);
  }

  private async reconciliar(
    clienteId: string,
    alteracao: AlteracaoContratual,
  ): Promise<Result<void, AppError>> {
    const gravada = await this.clientes.alteracaoContratualGravada(
      clienteId,
      alteracao.numero,
      alteracao.arquivoCaminho,
    );
    if (gravada.ok && gravada.value) return ok(undefined);
    return err(
      new EstadoInconsistenteError(
        `Não foi possível confirmar se a alteração foi anexada. O arquivo foi mantido (${alteracao.arquivoCaminho}); confira o Cliente antes de tentar de novo.`,
        clienteId,
      ),
    );
  }

  private async desfazerUpload(
    clienteId: string,
    caminho: string,
    erro: AppError,
  ): Promise<Result<void, AppError>> {
    const removido = await this.storage.remover([caminho]);
    if (removido.ok) return err(erro);
    this.erros.registrar(
      `Falha ao remover arquivo órfão (cliente=${clienteId}, caminho=${caminho}):`,
      removido.error.message,
    );
    return err(
      new EstadoInconsistenteError(
        "Não foi possível anexar a alteração nem remover o arquivo enviado. Avise o suporte.",
        clienteId,
      ),
    );
  }
}
