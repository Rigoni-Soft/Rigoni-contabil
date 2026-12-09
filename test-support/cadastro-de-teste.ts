import type { DadosDoClienteDaFicha } from "@/modules/clientes/application/dtos/dados-do-cliente-da-ficha.dto";
import type {
  CadastroOperacionalClienteDto,
  CadastroRhClienteDto,
} from "@/modules/clientes/application/ports/out/cliente-query.provider";

export const CLIENTE_DE_TESTE_ID = "9f1c9c6e-9d1a-4c9a-8b1e-2e2a4a5b6c7d";

export function cadastroOperacionalDeTeste(
  parcial: Partial<CadastroOperacionalClienteDto> = {},
): CadastroOperacionalClienteDto {
  return {
    id: CLIENTE_DE_TESTE_ID,
    empresa: "Padaria Pão Quente Ltda",
    cnpj: "11444777000161",
    regime: "simples_nacional",
    formaEnvio: "whatsapp",
    destinos: [],
    tiposDeEnvio: [],
    contatos: [],
    documentoObrigatorio: null,
    dasStatus: null,
    dataEnvioDas: null,
    parcelamentos: [],
    observacoesGerais: "",
    atividadeMes: { industria: false, comercio: false, servico: false },
    responsavelId: null,
    responsavelNome: null,
    ...parcial,
  };
}

export function dadosDaFichaDeTeste(
  parcial: Partial<DadosDoClienteDaFicha> = {},
): DadosDoClienteDaFicha {
  return {
    empresa: "Padaria Pão Quente Ltda",
    cnpj: "11444777000161",
    regime: "simples_nacional",
    email: "contato@padaria.com.br",
    contratoSocialCaminho: null,
    alteracoes: [],
    nomeFantasia: "Pão Quente",
    porte: "me",
    telefone: "11999990000",
    endereco: {
      cep: "01310100",
      logradouro: "Avenida Paulista",
      numero: "1000",
      complemento: "Sala 2",
      bairro: "Bela Vista",
      cidade: "São Paulo",
      uf: "SP",
    },
    origem: "abertura",
    escritorioAntigo: null,
    dataInicioResponsabilidade: "2026-12-01",
    dataFimResponsabilidade: null,
    protocolo: "2026-0001",
    codigoNoSistemaContabil: "PQ-01",
    socios: [
      {
        id: "6a1c1d3e-0000-4000-8000-000000000001",
        tipo: "pf",
        nome: "Maria Pão",
        identificacao: "52998224725",
        participacao: 60,
        administrador: true,
      },
      {
        id: "6a1c1d3e-0000-4000-8000-000000000002",
        tipo: "pj",
        nome: "Holding Pão Ltda",
        identificacao: "11222333000181",
        participacao: 40,
        administrador: false,
      },
    ],
    atividades: [
      {
        id: "6a1c1d3e-0000-4000-8000-000000000011",
        cnae: "1091102",
        descricao: "Fabricação de produtos de padaria e confeitaria",
        principal: true,
        anexos: ["I", "II"],
        elegivelFatorR: false,
      },
      {
        id: "6a1c1d3e-0000-4000-8000-000000000012",
        cnae: "4721102",
        descricao: "Padaria e confeitaria com predominância de revenda",
        principal: false,
        anexos: ["I"],
        elegivelFatorR: false,
      },
    ],
    valores: {
      despesasDeAbertura: 1500,
      honorariosMensais: 850.5,
      balancoAnual: 1200,
      irpjAnual: 0,
    },
    ...parcial,
  };
}

export function cadastroRhDeTeste(
  parcial: Partial<CadastroRhClienteDto> = {},
): CadastroRhClienteDto {
  return {
    id: CLIENTE_DE_TESTE_ID,
    empresa: "Padaria Pão Quente Ltda",
    cnpj: "11444777000161",
    contatos: [],
    observacoes: "",
    destinos: [],
    tiposDeEnvio: [],
    parcelamentos: [],
    ...parcial,
  };
}
