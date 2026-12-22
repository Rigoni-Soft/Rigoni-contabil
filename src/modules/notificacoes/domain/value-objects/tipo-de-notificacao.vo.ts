export const TIPOS_DE_NOTIFICACAO = [
  "novo_cliente",
  "nova_alteracao",
  "sem_meio_de_envio",
  "responsavel_atribuido",
  "responsavel_retirado",
  "resumo_de_atribuicao",
  "resumo_de_retirada",
  "formulario_devolvido",
  "formulario_confirmado",
] as const;
export type TipoDeNotificacaoValor = (typeof TIPOS_DE_NOTIFICACAO)[number];
