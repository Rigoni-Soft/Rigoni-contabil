export const ITENS_POR_PAGINA_DO_MENU = 6;

const ACAO_ATENDENTE = "atendente";

const SERVICOS_POR_PAGINA = ITENS_POR_PAGINA_DO_MENU - 1;

type ItemDoMenu<A extends string> = { rotulo: string; acao: A };

export type MenuDaUra<A extends string = string> = {
  acaoDe: (texto: string) => A | typeof ACAO_ATENDENTE | undefined;
  numeroDe: (acao: A | typeof ACAO_ATENDENTE) => string;
  pagina: (numero: number) => { linhas: string; pagina: number; total: number };
};

export function montarMenu<A extends string>(servicos: readonly ItemDoMenu<A>[]): MenuDaUra<A> {
  const atendente = { rotulo: "Falar com atendente", acao: ACAO_ATENDENTE } as const;
  const itens = [...servicos, atendente];
  const linha = (indice: number) => `${indice + 1} - ${itens[indice].rotulo}`;
  const cabeTudo = itens.length <= ITENS_POR_PAGINA_DO_MENU;
  const porPagina = cabeTudo ? servicos.length : SERVICOS_POR_PAGINA;
  const total = cabeTudo ? 1 : Math.ceil(servicos.length / SERVICOS_POR_PAGINA);

  return {
    acaoDe: (texto) => itens.find((_, indice) => String(indice + 1) === texto)?.acao,
    numeroDe: (acao) => String(itens.findIndex((item) => item.acao === acao) + 1),
    pagina: (numero) => {
      const pagina = numero >= 1 && numero <= total ? numero : 1;
      const inicio = (pagina - 1) * porPagina;
      const daPagina = servicos.slice(inicio, inicio + porPagina).map((_, i) => linha(inicio + i));
      const linhas = [...daPagina, linha(servicos.length)];
      if (total > 1) linhas.push("Digite *mais* para ver mais opções.");
      return { linhas: linhas.join("\n"), pagina, total };
    },
  };
}
