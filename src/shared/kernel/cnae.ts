export function formatarCnae(cnae: string): string {
  const digitos = cnae.replace(/\D/g, "");
  if (digitos.length !== 7) return cnae;
  return `${digitos.slice(0, 4)}-${digitos.slice(4, 5)}/${digitos.slice(5)}`;
}
