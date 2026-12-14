export const atendimentoCentralKeys = {
  conversaAberta: (atendimentoId: string | null) =>
    ["atendimento", "conversa-aberta", atendimentoId] as const,
};
