import {
  mesclarSugestoes,
  passosSugeridosPelaConsulta,
} from "@/modules/fichas/application/mappers/sugestoes-da-consulta.mapper";
import type {
  CriarFichaDeTransferenciaInput,
  CriarFichaDeTransferenciaOutput,
  CriarFichaDeTransferenciaPort,
} from "@/modules/fichas/application/ports/in/criar-ficha-de-transferencia.provider";
import type { CnpjEmUsoRepository } from "@/modules/fichas/application/ports/out/cnpj-em-uso.repository";
import type { ConsultorDeCnpjPort } from "@/modules/fichas/application/ports/out/consultor-de-cnpj.provider";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import { recusaDoCnpjEmUso } from "@/modules/fichas/domain/services/cnpj-em-uso.service";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { cnpjValido, normalizarCnpj } from "@/shared/kernel/cnpj";
import { err, ok, type Result } from "@/shared/kernel/result";

export class CriarFichaDeTransferencia implements CriarFichaDeTransferenciaPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly fichas: FichaRepository,
    private readonly cnpjs: CnpjEmUsoRepository,
    private readonly consultor: ConsultorDeCnpjPort,
  ) {}

  async execute(
    input: CriarFichaDeTransferenciaInput,
  ): Promise<Result<CriarFichaDeTransferenciaOutput, AppError>> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator || !pode(ator, "criar_ficha_de_transferencia")) {
      return err(new ForbiddenError("Só o Admin e o ADM criam formulário de transferência."));
    }
    if (!cnpjValido(input.cnpj)) {
      return err(new ValidationError("Informe um CNPJ válido.", { cnpj: ["CNPJ inválido."] }));
    }
    const cnpj = normalizarCnpj(input.cnpj);

    const onde = await this.cnpjs.onde(cnpj);
    if (!onde.ok) return onde;
    const recusa = recusaDoCnpjEmUso(onde.value);
    if (recusa) return err(recusa);

    const id = crypto.randomUUID();
    const ficha = Ficha.builder().comId(id).comTipo("transferencia").comCriadaPor(ator.id).build();
    if (!ficha.ok) return ficha;
    const criada = await this.fichas.criar(ficha.value);
    if (!criada.ok) return criada;

    const gravada = await this.fichas.salvarPasso(id, "empresa", { cnpj });
    if (!gravada.ok) return gravada;
    await this.aplicarSugestoes(id, cnpj);
    return ok({ id });
  }

  /** A consulta é uma ajuda: se falhar, a Ficha já nasceu com o CNPJ e o ADM preenche à mão. */
  private async aplicarSugestoes(fichaId: string, cnpj: string): Promise<void> {
    const consulta = await this.consultor.consultar(cnpj);
    if (!consulta.ok) return;
    const sugeridos = passosSugeridosPelaConsulta(consulta.value);
    const empresa = mesclarSugestoes(
      { cnpj },
      { ...sugeridos.empresa, consultaEm: consulta.value.consultadoEm },
    );
    await this.fichas.salvarPasso(fichaId, "empresa", empresa);
    if (Object.keys(sugeridos.endereco).length > 0) {
      await this.fichas.salvarPasso(fichaId, "endereco", sugeridos.endereco);
    }
  }
}
