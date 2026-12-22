import type { DadosDoClienteDaFicha } from "@/modules/clientes/application/dtos/dados-do-cliente-da-ficha.dto";
import type { DadosDosPassos } from "@/shared/kernel/minimos-da-ficha";
import type { RegimeValor } from "@/shared/kernel/regimes";
import { UUID_REGEX } from "@/shared/kernel/uuid";

type Registro = Record<string, unknown>;

const texto = (valor: unknown): string => (typeof valor === "string" ? valor.trim() : "");
const textoOuNulo = (valor: unknown): string | null => texto(valor) || null;
const noFormato = (valor: string, formato: RegExp): string | null =>
  formato.test(valor) ? valor : null;

const itens = (valor: unknown): Registro[] =>
  Array.isArray(valor)
    ? valor.filter((item): item is Registro => typeof item === "object" && !!item)
    : [];

export function clienteDaFichaDeAbertura(
  passos: DadosDosPassos,
  cnpj: string,
  novoId: () => string,
): DadosDoClienteDaFicha {
  const empresa: Registro = passos.empresa ?? {};
  return montarCliente(passos, cnpj, novoId, {
    origem: "abertura",
    dataInicioResponsabilidade: textoOuNulo(empresa.data),
    escritorioAntigo: null,
  });
}

export function clienteDaFichaDeTransferencia(
  passos: DadosDosPassos,
  cnpj: string,
  novoId: () => string,
): DadosDoClienteDaFicha {
  const empresa: Registro = passos.empresa ?? {};
  return montarCliente(passos, cnpj, novoId, {
    origem: "transferencia",
    dataInicioResponsabilidade: textoOuNulo(empresa.dataDeInicio),
    escritorioAntigo: textoOuNulo(empresa.escritorioAntigo),
  });
}

export function clienteDaFichaDeAlteracao(
  passos: DadosDosPassos,
  cnpj: string,
  novoId: () => string,
): DadosDoClienteDaFicha {
  const dados = montarCliente(passos, cnpj, novoId, {
    origem: null,
    dataInicioResponsabilidade: null,
    escritorioAntigo: null,
  });
  return {
    ...dados,
    // A alteração só limpa o fim da responsabilidade (reativação); a baixa é de outra Ficha.
    dataFimResponsabilidade: textoOuNulo(passos.empresa?.dataDeFim),
    socios: dados.socios.map((socio) =>
      UUID_REGEX.test(socio.ref) ? { ...socio, id: socio.ref } : socio,
    ),
  };
}

type OrigemDoCliente = Pick<
  DadosDoClienteDaFicha,
  "origem" | "dataInicioResponsabilidade" | "escritorioAntigo"
>;

function montarCliente(
  passos: DadosDosPassos,
  cnpj: string,
  novoId: () => string,
  origem: OrigemDoCliente,
): DadosDoClienteDaFicha {
  const empresa: Registro = passos.empresa ?? {};
  const endereco: Registro = passos.endereco ?? {};

  return {
    empresa: texto(Array.isArray(empresa.razaoSocial) ? empresa.razaoSocial[0] : ""),
    cnpj,
    regime: empresa.regime as RegimeValor,
    email: textoOuNulo(empresa.email)?.toLowerCase() ?? null,
    nomeFantasia: textoOuNulo(empresa.nomeFantasia),
    porte: textoOuNulo(empresa.porte),
    telefone: textoOuNulo(empresa.telefone),
    endereco: {
      cep: noFormato(texto(endereco.cep), /^\d{8}$/),
      logradouro: textoOuNulo(endereco.logradouro),
      numero: textoOuNulo(endereco.numero),
      complemento: textoOuNulo(endereco.complemento),
      bairro: textoOuNulo(endereco.bairro),
      cidade: textoOuNulo(endereco.cidade),
      uf: noFormato(texto(endereco.uf).toUpperCase(), /^[A-Z]{2}$/),
    },
    ...origem,
    dataFimResponsabilidade: null,
    protocolo: null,
    codigoNoSistemaContabil: null,
    contratoSocialCaminho: null,
    alteracoes: [],
    socios: itens(passos.socios?.socios).map((socio, indice) => ({
      id: novoId(),
      ref: texto(socio.id) || String(indice),
      tipo: socio.tipo === "pj" ? "pj" : "pf",
      nome: texto(socio.nome),
      identificacao: textoOuNulo(socio.identificacao),
      participacao: typeof socio.participacao === "number" ? socio.participacao : null,
      administrador: socio.administrador === true,
    })),
    atividades: itens(passos.atividade?.atividades).map((atividade) => ({
      ...(atividade as Omit<DadosDoClienteDaFicha["atividades"][number], "id">),
      id: novoId(),
    })),
    contatos: itens(passos.contatos?.contatos).map((contato, indice) => ({
      nome: texto(contato.nome) || `Contato ${indice + 1}`,
      telefone: textoOuNulo(contato.telefone),
      email: textoOuNulo(contato.email),
    })),
    valores: (passos.valores as DadosDoClienteDaFicha["valores"] | undefined) ?? null,
  };
}
