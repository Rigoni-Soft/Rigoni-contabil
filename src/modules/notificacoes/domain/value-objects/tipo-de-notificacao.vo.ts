export const TIPOS_DE_NOTIFICACAO = [
  "novo_cliente",
  "nova_alteracao",
  "sem_meio_de_envio",
  "responsavel_atribuido",
  "responsavel_retirado",
  "resumo_de_atribuicao",
  "resumo_de_retirada",
  "formulario_link_gerado",
  "formulario_enviado_pelo_prospect",
  "formulario_enviado_ao_adm",
  "formulario_para_confirmar",
  "formulario_confirmado",
  "formulario_devolvido",
  "formulario_cancelamento_pedido",
  "formulario_cancelamento_anuido",
  "formulario_cancelamento_negado",
] as const;
export type TipoDeNotificacaoValor = (typeof TIPOS_DE_NOTIFICACAO)[number];
