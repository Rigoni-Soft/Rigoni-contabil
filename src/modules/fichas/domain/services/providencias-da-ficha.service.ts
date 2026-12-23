import {
  ESTADOS_DA_PROVIDENCIA,
  type EstadoDaProvidencia,
  type ModeloDeProvidencia,
  type TipoDeFichaDoCatalogo,
} from "@/shared/kernel/catalogo-de-providencias";
import { dataIsoValida } from "@/shared/kernel/data-iso";

export type RegistroDeProvidencia = {
  chave: string;
  estado: EstadoDaProvidencia;
  data: string | null;
  observacao: string | null;
  valor: string | null;
  setorDoAcesso: string | null;
  responsavel: string | null;
  marcadoEm: string | null;
};

export type ProvidenciaDaFicha = Omit<ModeloDeProvidencia, "valor"> & {
  tipoDeValor: ModeloDeProvidencia["valor"];
  estado: EstadoDaProvidencia;
  data: string | null;
  observacao: string | null;
  valor: string | null;
  setorDoAcesso: string | null;
  responsavel: string | null;
  marcadoEm: string | null;
  prazo: string | null;
  documentoAnexado: boolean;
  cumprida: boolean;
};

export type MarcaDeProvidencia = {
  estado: string;
  data: string | null;
  observacao: string | null;
  valor: string | null;
  setorDoAcesso: string | null;
  responsavel: string | null;
};

export type MarcaComChave = MarcaDeProvidencia & { chave: string };

type Passos = Record<string, Record<string, unknown> | undefined>;

const DIA_EM_MS = 86_400_000;
export const TAMANHO_MAXIMO_DA_OBSERVACAO = 500;
export const TAMANHO_MAXIMO_DO_VALOR = 100;
export const TAMANHO_MAXIMO_DO_RESPONSAVEL = 120;

const CHAVE_DA_DATA_BASE: Partial<Record<TipoDeFichaDoCatalogo, string>> = {
  abertura: "data",
  transferencia: "dataDeInicio",
};

function texto(valor: unknown): string | null {
  return typeof valor === "string" && valor.trim() !== "" ? valor.trim() : null;
}

const dataIso = (valor: string | null) => (valor && dataIsoValida(valor) ? valor : null);

export function modelosDaFicha(
  catalogo: readonly ModeloDeProvidencia[],
  tipo: TipoDeFichaDoCatalogo,
  regime: string | null,
  regimeAnterior: string | null = null,
): ModeloDeProvidencia[] {
  if (tipo === "alteracao" && (regimeAnterior === null || regimeAnterior === regime)) return [];
  return catalogo
    .filter(
      (modelo) =>
        modelo.tipos.includes(tipo) &&
        (modelo.regimes === null || (regime !== null && modelo.regimes.some((r) => r === regime))),
    )
    .toSorted((a, b) => a.ordem - b.ordem);
}

export function dataBaseDaFicha(tipo: TipoDeFichaDoCatalogo, passos: Passos): string | null {
  const chave = CHAVE_DA_DATA_BASE[tipo];
  return chave ? dataIso(texto(passos.empresa?.[chave])) : null;
}

export function somarDias(dataBase: string, dias: number): string {
  const [ano, mes, dia] = dataBase.split("-").map(Number);
  return new Date(Date.UTC(ano, mes - 1, dia) + dias * DIA_EM_MS).toISOString().slice(0, 10);
}

export type MarcoDoPrazo = "a_vencer" | "vencida";

export function marcoDoPrazo(prazo: string, hoje: string): MarcoDoPrazo | null {
  const dias = diasParaVencer(prazo, hoje);
  if (dias < 0) return "vencida";
  return dias <= 7 ? "a_vencer" : null;
}

export function diasParaVencer(prazo: string, hoje: string): number {
  const dia = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
  return Math.round((dia(prazo) - dia(hoje)) / DIA_EM_MS);
}

export function montarProvidencias(
  catalogo: readonly ModeloDeProvidencia[],
  tipo: TipoDeFichaDoCatalogo,
  passos: Passos,
  registros: readonly RegistroDeProvidencia[],
  categoriasAnexadas: readonly string[],
  regimeAnterior: string | null = null,
): ProvidenciaDaFicha[] {
  const regime = texto(passos.empresa?.regime);
  const dataBase = dataBaseDaFicha(tipo, passos);
  return modelosDaFicha(catalogo, tipo, regime, regimeAnterior).map((modelo) => {
    const registro = registros.find((item) => item.chave === modelo.chave);
    const estado = registro?.estado ?? "a_fazer";
    const documentoAnexado =
      modelo.documento !== null && categoriasAnexadas.includes(modelo.documento);
    const { valor: tipoDeValor, ...restoDoModelo } = modelo;
    return {
      ...restoDoModelo,
      tipoDeValor,
      estado,
      data: registro?.data ?? null,
      observacao: registro?.observacao ?? null,
      valor: registro?.valor ?? null,
      setorDoAcesso: registro?.setorDoAcesso ?? null,
      responsavel: registro?.responsavel ?? null,
      marcadoEm: registro?.marcadoEm ?? null,
      prazo: dataBase && modelo.prazoDias ? somarDias(dataBase, modelo.prazoDias) : null,
      documentoAnexado,
      cumprida: estado === "feito" || estado === "nao_se_aplica" || documentoAnexado,
    };
  });
}

export function pendentesParaConcluir(providencias: readonly ProvidenciaDaFicha[]) {
  return providencias.filter((item) => item.obrigatoria && !item.cumprida);
}

export function vencida(providencia: ProvidenciaDaFicha, hoje: string): boolean {
  return !providencia.cumprida && providencia.prazo !== null && providencia.prazo < hoje;
}

export function validarMarca(
  modelo: Pick<ModeloDeProvidencia, "valor" | "acessoAPortal">,
  marca: MarcaDeProvidencia,
): string | null {
  if (!ESTADOS_DA_PROVIDENCIA.some((estado) => estado === marca.estado)) {
    return "Escolha o estado da providência.";
  }
  if (marca.data !== null && dataIso(marca.data) === null) return "Informe uma data válida.";
  if ((marca.observacao?.length ?? 0) > TAMANHO_MAXIMO_DA_OBSERVACAO) {
    return `A observação aceita até ${TAMANHO_MAXIMO_DA_OBSERVACAO} caracteres.`;
  }
  if ((marca.responsavel?.length ?? 0) > TAMANHO_MAXIMO_DO_RESPONSAVEL) {
    return `O responsável aceita até ${TAMANHO_MAXIMO_DO_RESPONSAVEL} caracteres.`;
  }
  if (marca.valor !== null && modelo.valor === null) return "Esta providência não guarda valor.";
  if ((marca.valor?.length ?? 0) > TAMANHO_MAXIMO_DO_VALOR) {
    return `O valor aceita até ${TAMANHO_MAXIMO_DO_VALOR} caracteres.`;
  }
  if (marca.setorDoAcesso !== null && !modelo.acessoAPortal) {
    return "Só a providência de acesso a portal guarda o Setor que tem o acesso.";
  }
  return null;
}
