import { FichaBuilder } from "@/modules/fichas/domain/builders/ficha.builder";
import {
  atividadesDoPasso,
  atribuirAtividade,
  removerAtividade,
  type AtividadeDaFicha,
  type AtividadeDaTabela,
} from "@/modules/fichas/domain/services/atividades-da-ficha.service";
import { pendenciasParaEnviar } from "@/modules/fichas/domain/services/minimos-de-envio.service";
import { EstadoDaFicha } from "@/modules/fichas/domain/value-objects/estado-da-ficha.vo";
import { PassoDaFicha } from "@/modules/fichas/domain/value-objects/passo-da-ficha.vo";
import type { TipoDeFicha } from "@/modules/fichas/domain/value-objects/tipo-de-ficha.vo";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ValidationError } from "@/shared/errors/validation.error";
import type { DadosDosPassos } from "@/shared/kernel/minimos-da-ficha";
import { err, ok, type Result } from "@/shared/kernel/result";

export type FichaId = string;

export type FichaProps = {
  id: FichaId;
  tipo: TipoDeFicha;
  estado: EstadoDaFicha;
  criadaPor: string;
  passos: DadosDosPassos;
};

export class Ficha {
  private constructor(private readonly props: Readonly<FichaProps>) {}

  static builder(): FichaBuilder {
    return new FichaBuilder((props) => new Ficha(props));
  }

  get id(): FichaId {
    return this.props.id;
  }

  get tipo(): TipoDeFicha {
    return this.props.tipo;
  }

  get estado(): EstadoDaFicha {
    return this.props.estado;
  }

  get criadaPor(): string {
    return this.props.criadaPor;
  }

  get passos(): DadosDosPassos {
    return this.props.passos;
  }

  get atividades(): AtividadeDaFicha[] {
    return atividadesDoPasso(this.props.passos.atividade);
  }

  pendenciasParaEnviar(): string[] {
    return pendenciasParaEnviar(this.props.tipo.valor, this.props.passos);
  }

  atribuirAtividade(
    escolhida: AtividadeDaTabela,
    principal: boolean,
  ): Result<Ficha, ConflictError> {
    return this.comAtividades(atribuirAtividade(this.atividades, escolhida, principal));
  }

  removerAtividade(cnae: string): Result<Ficha, ConflictError> {
    return this.comAtividades(removerAtividade(this.atividades, cnae));
  }

  private comAtividades(atividades: AtividadeDaFicha[]): Result<Ficha, ConflictError> {
    const passo = PassoDaFicha.criar("atividade");
    if (!passo.ok) throw passo.error;
    return this.salvarPasso(passo.value, { ...this.props.passos.atividade, atividades });
  }

  salvarPasso(passo: PassoDaFicha, dados: Record<string, unknown>): Result<Ficha, ConflictError> {
    if (!this.props.estado.emRascunho) {
      return err(new ConflictError("A Ficha já foi enviada e não aceita mais alteração."));
    }
    return ok(new Ficha({ ...this.props, passos: { ...this.props.passos, [passo.valor]: dados } }));
  }

  enviar(): Result<Ficha, ConflictError | ValidationError> {
    if (!this.props.estado.emRascunho) {
      return err(new ConflictError("A Ficha já foi enviada."));
    }
    const pendencias = this.pendenciasParaEnviar();
    if (pendencias.length > 0) return err(new ValidationError(pendencias.join(" ")));
    const enviada = EstadoDaFicha.criar("enviada");
    if (!enviada.ok) return enviada;
    return ok(new Ficha({ ...this.props, estado: enviada.value }));
  }
}
