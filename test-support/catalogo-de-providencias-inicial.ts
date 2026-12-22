import type { ModeloDeProvidencia } from "@/shared/kernel/catalogo-de-providencias";

const ABERTURA_E_TRANSFERENCIA = ["abertura", "transferencia"] as const;

const modelo = (
  ordem: number,
  chave: string,
  nome: string,
  parcial: Partial<ModeloDeProvidencia> = {},
): ModeloDeProvidencia => ({
  chave,
  nome,
  tipos: ABERTURA_E_TRANSFERENCIA,
  regimes: null,
  obrigatoria: false,
  valor: null,
  documento: null,
  prazoDias: null,
  acessoAPortal: false,
  ordem,
  ...parcial,
});

const PRAZO_DE_30_DIAS = { prazoDias: 30 } as const;
const COM_A_TROCA_DE_REGIME = ["abertura", "transferencia", "alteracao"] as const;

export const CATALOGO_INICIAL_DE_PROVIDENCIAS: readonly ModeloDeProvidencia[] = [
  modelo(5, "alteracao_contratual", "Alteração contratual", {
    tipos: ["alteracao"],
    obrigatoria: true,
    documento: "alteracoes_contratuais",
  }),
  modelo(10, "procuracao_do_escritorio", "Procuração do escritório", {
    obrigatoria: true,
    documento: "procuracoes",
  }),
  modelo(20, "contrato_de_prestacao", "Contrato de prestação de serviços", {
    obrigatoria: true,
    documento: "contrato_de_prestacao",
  }),
  modelo(30, "codigo_no_sistema_contabil", "Código do Cliente no sistema contábil", {
    obrigatoria: true,
    valor: "codigo_no_sistema_contabil",
  }),
  modelo(40, "procuracao_da_receita", "Procuração da Receita", {
    tipos: COM_A_TROCA_DE_REGIME,
    obrigatoria: true,
    regimes: ["lucro_presumido"],
    ...PRAZO_DE_30_DIAS,
  }),
  modelo(50, "codigo_do_simples", "Código do Simples Nacional", {
    tipos: COM_A_TROCA_DE_REGIME,
    obrigatoria: true,
    regimes: ["simples_nacional"],
    documento: "codigo_do_simples",
    ...PRAZO_DE_30_DIAS,
  }),
  modelo(60, "receita_estadual", "Receita Estadual", {
    tipos: COM_A_TROCA_DE_REGIME,
    obrigatoria: true,
    regimes: ["simples_nacional", "lucro_presumido"],
    documento: "receita_estadual",
  }),
  modelo(70, "protocolo_da_abertura", "Protocolo da abertura", {
    tipos: ["abertura"],
    valor: "protocolo",
  }),
  modelo(80, "ponto_de_referencia", "Declaração de ponto de referência"),
  modelo(90, "vinculo_com_a_prefeitura", "Vínculo com a prefeitura", {
    valor: "protocolo",
    acessoAPortal: true,
  }),
  modelo(100, "bombeiros", "Bombeiros"),
  modelo(110, "vigilancia_sanitaria", "Vigilância sanitária"),
  modelo(120, "alvara", "Alvará", { documento: "alvara" }),
  modelo(130, "baixa_do_alvara", "Baixa do alvará", { tipos: ["baixa"] }),
  modelo(140, "baixa_na_receita_estadual", "Baixa na Receita Estadual", { tipos: ["baixa"] }),
];
