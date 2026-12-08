import type { DadosDoCliente } from "@/modules/clientes/application/dtos/dados-do-cliente.dto";
import type {
  EditarDadosDoClienteInput,
  EditarDadosDoClientePort,
} from "@/modules/clientes/application/ports/in/editar-dados-do-cliente.provider";
import type { AuditoriaPort } from "@/modules/clientes/application/ports/out/auditoria.provider";
import type { ClienteQueryPort } from "@/modules/clientes/application/ports/out/cliente-query.provider";
import type { ClienteRepository } from "@/modules/clientes/application/ports/out/cliente.repository";
import type { SessaoPort } from "@/modules/clientes/application/ports/out/sessao.provider";
import { Cliente } from "@/modules/clientes/domain/entities/cliente.entity";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ResultadoIncertoError } from "@/shared/errors/resultado-incerto.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { err, ok, type Result } from "@/shared/kernel/result";

export class EditarDadosDoCliente implements EditarDadosDoClientePort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly consulta: ClienteQueryPort,
    private readonly clientes: ClienteRepository,
    private readonly auditoria: AuditoriaPort,
  ) {}

  async execute(input: EditarDadosDoClienteInput): Promise<Result<DadosDoCliente, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "editar_dados_do_cliente")) {
      return err(new ForbiddenError("Só o Admin e o ADM editam os dados do Cliente."));
    }

    const atual = await this.consulta.buscarDadosDoCliente(input.clienteId);
    if (!atual.ok) return atual;
    if (!atual.value) return err(new NotFoundError("Cliente não encontrado."));
    const { id, regime, cnpj: cnpjAtual } = atual.value;

    const falhar = async (erro: AppError) => {
      await this.auditoria.registrar({
        ator: ator.id,
        setor: ator.setor,
        acao: "cliente.editar-dados",
        alvo: cnpjAtual,
        resultado: "falha",
      });
      return err(erro);
    };

    const construido = Cliente.builder()
      .restaurar({
        id,
        empresa: input.empresa.trim(),
        cnpj: input.cnpj,
        regime,
        email: input.email,
        contratoSocialCaminho: null,
        alteracoesContratuais: [],
      })
      .build();
    if (!construido.ok) return falhar(construido.error);

    const gravado = await this.clientes.atualizarDados(construido.value, input.lido);
    // Sem desfecho conhecido a gravação pode ter valido, e a RPC já teria auditado o sucesso.
    if (!gravado.ok) {
      return gravado.error instanceof ResultadoIncertoError ? gravado : falhar(gravado.error);
    }

    const { empresa, cnpj, email } = construido.value;
    return ok({ empresa, cnpj: cnpj.valor, email: email?.valor ?? null });
  }
}
