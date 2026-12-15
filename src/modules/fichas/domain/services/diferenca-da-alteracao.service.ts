import type { DadosDosPassos } from "@/shared/kernel/minimos-da-ficha";

export type CampoAlterado = { chave: string; rotulo: string; atual: string; proposto: string };

type Registro = Record<string, unknown>;

const texto = (valor: unknown): string => (typeof valor === "string" ? valor.trim() : "");
const lista = (valor: unknown): Registro[] =>
  Array.isArray(valor)
    ? valor.filter((item): item is Registro => typeof item === "object" && !!item)
    : [];

const CAMPOS_DA_EMPRESA: Array<[string, string]> = [
  ["cnpj", "CNPJ"],
  ["regime", "Regime"],
  ["email", "E-mail"],
  ["nomeFantasia", "Nome fantasia"],
  ["porte", "Porte"],
  ["telefone", "Telefone"],
];

const CAMPOS_DO_ENDERECO: Array<[string, string]> = [
  ["cep", "CEP"],
  ["logradouro", "Logradouro"],
  ["numero", "Número"],
  ["complemento", "Complemento"],
  ["bairro", "Bairro"],
  ["cidade", "Cidade"],
  ["uf", "UF"],
];

const CAMPOS_DOS_VALORES: Array<[string, string]> = [
  ["despesasDeAbertura", "Despesas de abertura"],
  ["honorariosMensais", "Honorários mensais"],
  ["balancoAnual", "Balanço anual"],
  ["irpjAnual", "IRPJ anual"],
];

const numero = (valor: unknown): string => (typeof valor === "number" ? String(valor) : "");

function atividades(passo: Registro | undefined): string {
  return lista(passo?.atividades)
    .map(
      (a) => `${texto(a.cnae)} ${texto(a.descricao)}${a.principal === true ? " (principal)" : ""}`,
    )
    .sort()
    .join("; ");
}

function socios(passo: Registro | undefined): string {
  return lista(passo?.socios)
    .map((s) => {
      const parte = typeof s.participacao === "number" ? ` ${s.participacao}%` : "";
      return `${texto(s.nome)}${parte}${s.administrador === true ? " (administrador)" : ""}`;
    })
    .sort()
    .join("; ");
}

function porCampos(
  chavePasso: string,
  campos: Array<[string, string]>,
  atual: Registro | undefined,
  proposto: Registro | undefined,
  leitura: (valor: unknown) => string,
): CampoAlterado[] {
  if (!proposto) return [];
  return campos.flatMap(([campo, rotulo]) => {
    const antes = leitura(atual?.[campo]);
    const depois = leitura(proposto[campo]);
    return antes === depois
      ? []
      : [{ chave: `${chavePasso}.${campo}`, rotulo, atual: antes, proposto: depois }];
  });
}

/** Só o que a Ficha de alteração muda: o valor atual do Cliente ao lado do proposto. */
export function diferencasDaAlteracao(
  atual: DadosDosPassos,
  proposto: DadosDosPassos,
): CampoAlterado[] {
  const nomeAtual = Array.isArray(atual.empresa?.razaoSocial)
    ? texto(atual.empresa.razaoSocial[0])
    : "";
  const nomeProposto = Array.isArray(proposto.empresa?.razaoSocial)
    ? texto(proposto.empresa.razaoSocial[0])
    : "";
  const razao: CampoAlterado[] =
    proposto.empresa && nomeAtual !== nomeProposto
      ? [
          {
            chave: "empresa.razaoSocial",
            rotulo: "Razão social",
            atual: nomeAtual,
            proposto: nomeProposto,
          },
        ]
      : [];
  const listas: CampoAlterado[] = [];
  if (proposto.atividade && atividades(atual.atividade) !== atividades(proposto.atividade)) {
    listas.push({
      chave: "atividade.atividades",
      rotulo: "Atividades",
      atual: atividades(atual.atividade),
      proposto: atividades(proposto.atividade),
    });
  }
  if (proposto.socios && socios(atual.socios) !== socios(proposto.socios)) {
    listas.push({
      chave: "socios.socios",
      rotulo: "Sócios",
      atual: socios(atual.socios),
      proposto: socios(proposto.socios),
    });
  }
  // Quem não vê os valores não os recebe em "atual": sem ele não há o que comparar.
  const valores = atual.valores
    ? porCampos("valores", CAMPOS_DOS_VALORES, atual.valores, proposto.valores, numero)
    : [];
  return [
    ...razao,
    ...porCampos("empresa", CAMPOS_DA_EMPRESA, atual.empresa, proposto.empresa, texto),
    ...porCampos("endereco", CAMPOS_DO_ENDERECO, atual.endereco, proposto.endereco, texto),
    ...listas,
    ...valores,
  ];
}
