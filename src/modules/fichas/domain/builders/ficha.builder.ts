import type {
  Ficha,
  FichaProps,
  IdentificacaoDoProspect,
  PedidoDeCancelamento,
} from "@/modules/fichas/domain/entities/ficha.entity";
import { EstadoDaFicha } from "@/modules/fichas/domain/value-objects/estado-da-ficha.vo";
import { PassoDaFicha } from "@/modules/fichas/domain/value-objects/passo-da-ficha.vo";
import { TipoDeFicha } from "@/modules/fichas/domain/value-objects/tipo-de-ficha.vo";
import { ValidationError } from "@/shared/errors/validation.error";
import type { DadosDosPassos } from "@/shared/kernel/minimos-da-ficha";
import { err, ok, type Result } from "@/shared/kernel/result";

export type FichaRestaurar = {
  id: string;
  tipo: string;
  estado: string;
  criadaPor: string;
  preenchidaPor?: readonly string[];
  delegadoId?: string | null;
  comOProspect?: boolean;
  verificada?: boolean;
  prospect?: IdentificacaoDoProspect | null;
  clienteId?: string | null;
  pontoSemVolta?: boolean;
  pedidoDeCancelamento?: PedidoDeCancelamento | null;
  passos: Record<string, Record<string, unknown>>;
};

export class FichaBuilder {
  private id?: string;
  private tipo?: string;
  private estado = "rascunho";
  private criadaPor?: string;
  private preenchidaPor: readonly string[] = [];
  private delegadoId: string | null = null;
  private comOProspect = false;
  private verificada = false;
  private prospect: IdentificacaoDoProspect | null = null;
  private clienteId: string | null = null;
  private pontoSemVolta = false;
  private pedidoDeCancelamento: PedidoDeCancelamento | null = null;
  private passos: Record<string, Record<string, unknown>> = {};

  constructor(private readonly criar: (props: FichaProps) => Ficha) {}

  comId(id: string): this {
    this.id = id;
    return this;
  }

  comTipo(tipo: string): this {
    this.tipo = tipo;
    return this;
  }

  comCriadaPor(criadaPor: string): this {
    this.criadaPor = criadaPor;
    return this;
  }

  restaurar(dados: FichaRestaurar): this {
    this.id = dados.id;
    this.tipo = dados.tipo;
    this.estado = dados.estado;
    this.criadaPor = dados.criadaPor;
    this.preenchidaPor = dados.preenchidaPor ?? [];
    this.delegadoId = dados.delegadoId ?? null;
    this.comOProspect = dados.comOProspect ?? false;
    this.verificada = dados.verificada ?? false;
    this.prospect = dados.prospect ?? null;
    this.clienteId = dados.clienteId ?? null;
    this.pontoSemVolta = dados.pontoSemVolta ?? false;
    this.pedidoDeCancelamento = dados.pedidoDeCancelamento ?? null;
    this.passos = dados.passos;
    return this;
  }

  build(): Result<Ficha, ValidationError> {
    const erros: string[] = [];
    if (!this.id) erros.push("Formulário sem id.");
    if (!this.criadaPor) erros.push("Formulário sem autor.");
    const tipo = TipoDeFicha.criar(this.tipo ?? "");
    if (!tipo.ok) erros.push(tipo.error.message);
    const estado = EstadoDaFicha.criar(this.estado);
    if (!estado.ok) erros.push(estado.error.message);
    const passos = this.validarPassos();
    if (!passos.ok) erros.push(passos.error.message);

    if (erros.length > 0 || !tipo.ok || !estado.ok || !passos.ok || !this.id || !this.criadaPor) {
      return err(new ValidationError(erros.join(" ")));
    }
    return ok(
      this.criar({
        id: this.id,
        tipo: tipo.value,
        estado: estado.value,
        criadaPor: this.criadaPor,
        preenchidaPor: this.preenchidaPor,
        delegadoId: this.delegadoId,
        comOProspect: this.comOProspect,
        verificada: this.verificada,
        prospect: this.prospect,
        clienteId: this.clienteId,
        pontoSemVolta: this.pontoSemVolta,
        pedidoDeCancelamento: this.pedidoDeCancelamento,
        passos: passos.value,
      }),
    );
  }

  private validarPassos(): Result<DadosDosPassos, ValidationError> {
    const invalido = Object.keys(this.passos)
      .map((nome) => PassoDaFicha.criar(nome))
      .find((passo) => !passo.ok);
    return invalido && !invalido.ok ? err(invalido.error) : ok(this.passos);
  }
}
