import { clienteParaDto } from "@/modules/clientes/application/mappers/cliente-para-dto.mapper";
import type {
  CriarClienteInput,
  CriarClienteOutput,
  CriarClientePort,
} from "@/modules/clientes/application/ports/in/criar-cliente.provider";
import type { ArquivoStoragePort } from "@/modules/clientes/application/ports/out/arquivo-storage.provider";
import type { AuditoriaPort } from "@/modules/clientes/application/ports/out/auditoria.provider";
import type { ClienteRepository } from "@/modules/clientes/application/ports/out/cliente.repository";
import type { RegistroDeErrosPort } from "@/modules/clientes/application/ports/out/registro-de-erros.provider";
import type {
  AtorSessaoDto,
  SessaoPort,
} from "@/modules/clientes/application/ports/out/sessao.provider";
import type { AlteracaoContratualRestaurar } from "@/modules/clientes/domain/builders/cliente.builder";
import { Cliente } from "@/modules/clientes/domain/entities/cliente.entity";
import { AlteracaoContratual } from "@/modules/clientes/domain/value-objects/alteracao-contratual.vo";
import { Cnpj } from "@/modules/clientes/domain/value-objects/cnpj.vo";
import type { AppError } from "@/shared/errors/app.error";
import { EstadoInconsistenteError } from "@/shared/errors/estado-inconsistente.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ResultadoIncertoError } from "@/shared/errors/resultado-incerto.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { semBarras } from "@/shared/kernel/nome-de-arquivo";
import { err, ok, type Result } from "@/shared/kernel/result";

function manterUploadsParaConferencia(enviados: string[]): void {
  enviados.length = 0;
}

export class CriarCliente implements CriarClientePort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly clientes: ClienteRepository,
    private readonly storage: ArquivoStoragePort,
    private readonly auditoria: AuditoriaPort,
    private readonly erros: RegistroDeErrosPort,
  ) {}

  async execute(input: CriarClienteInput): Promise<Result<CriarClienteOutput, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "criar_cliente")) {
      return err(new ForbiddenError("Só Admin cadastra Cliente."));
    }

    const id = crypto.randomUUID();
    const enviados: string[] = [];
    const criado = await this.cadastrar(id, input, enviados);
    if (criado.ok) return criado;
    return this.falhar(ator, input, id, criado.error, enviados);
  }

  private async cadastrar(
    id: string,
    input: CriarClienteInput,
    enviados: string[],
  ): Promise<Result<CriarClienteOutput, AppError>> {
    const cnpj = Cnpj.criar(input.cnpj);
    if (!cnpj.ok) return cnpj;

    let contratoSocialCaminho: string | null = null;
    if (input.contratoSocial) {
      const contratoSocial = await this.storage.enviar(
        `${id}/contrato-social/${semBarras(input.contratoSocial.name)}`,
        input.contratoSocial,
      );
      if (!contratoSocial.ok) return contratoSocial;
      enviados.push(contratoSocial.value.caminho);
      contratoSocialCaminho = contratoSocial.value.caminho;
    }

    const alteracoes = await this.enviarAlteracoes(id, input.alteracoesContratuais, enviados);
    if (!alteracoes.ok) return alteracoes;

    const construido = Cliente.builder()
      .comId(id)
      .comEmpresa(input.empresa)
      .comCnpj(cnpj.value.valor)
      .comRegime(input.regime)
      .comContratoSocialCaminho(contratoSocialCaminho)
      .comEmail(input.email ?? null)
      .comAlteracoesContratuais(alteracoes.value)
      .build();
    if (!construido.ok) return construido;

    const salvo = await this.clientes.criar(construido.value);
    if (!salvo.ok) {
      if (!(salvo.error instanceof ResultadoIncertoError)) return salvo;
      const gravado = await this.clientes.buscarPorId(id);
      if (!(gravado.ok && gravado.value)) {
        manterUploadsParaConferencia(enviados);
        return err(
          new EstadoInconsistenteError(
            "Não foi possível confirmar se o Cliente foi cadastrado. Os documentos foram mantidos; confira a lista de Clientes antes de tentar de novo.",
            id,
          ),
        );
      }
    }

    return ok({ cliente: clienteParaDto(construido.value) });
  }

  private async enviarAlteracoes(
    clienteId: string,
    alteracoes: CriarClienteInput["alteracoesContratuais"],
    enviados: string[],
  ): Promise<Result<AlteracaoContratualRestaurar[], AppError>> {
    const restauradas: AlteracaoContratualRestaurar[] = [];
    for (const alteracao of alteracoes) {
      const caminho = AlteracaoContratual.caminhoDoArquivo(
        clienteId,
        alteracao.numero,
        alteracao.arquivo.name,
      );
      const enviado = await this.storage.enviar(caminho, alteracao.arquivo);
      if (!enviado.ok) return enviado;
      enviados.push(enviado.value.caminho);
      restauradas.push({
        numero: alteracao.numero,
        data: alteracao.data,
        arquivoCaminho: enviado.value.caminho,
      });
    }
    return ok(restauradas);
  }

  private async falhar(
    ator: AtorSessaoDto,
    input: CriarClienteInput,
    clienteId: string,
    erro: AppError,
    enviados: string[],
  ): Promise<Result<CriarClienteOutput, AppError>> {
    const removido = await this.removerEnviados(enviados);
    if (removido.ok) {
      await this.registrarAuditoria(ator, input, "falha");
      return err(erro);
    }

    this.erros.registrar(
      `Falha ao compensar uploads órfãos (cliente=${clienteId}, cnpj=${input.cnpj}, caminhos=${enviados.join(",")}):`,
      removido.error.message,
    );
    await this.registrarAuditoria(ator, input, "falha_compensacao");
    return err(
      new EstadoInconsistenteError(
        "O cadastro falhou e não foi possível remover os documentos enviados. Avise o suporte.",
        clienteId,
      ),
    );
  }

  private async removerEnviados(enviados: string[]): Promise<Result<void, AppError>> {
    return enviados.length === 0 ? ok(undefined) : this.storage.remover(enviados);
  }

  private async registrarAuditoria(
    ator: AtorSessaoDto,
    input: CriarClienteInput,
    resultado: "falha" | "falha_compensacao",
  ): Promise<void> {
    await this.auditoria.registrar({
      ator: ator.id,
      setor: ator.setor,
      acao: "cliente.criar",
      alvo: input.cnpj,
      resultado,
    });
  }
}
