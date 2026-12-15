export type EstadoDoLinkValor = "ativo" | "expirado" | "revogado";

export function estadoDoLink(
  link: { expiraEm: string; revogadoEm: string | null },
  agora: Date,
): EstadoDoLinkValor {
  if (link.revogadoEm) return "revogado";
  return Date.parse(link.expiraEm) > agora.getTime() ? "ativo" : "expirado";
}
