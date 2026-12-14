const CPF_COM_ONZE_DIGITOS = /^\d{11}$/;
const CPF_COM_UM_SO_DIGITO = /^(\d)\1{10}$/;
const MODULO_DO_DIGITO = 11;

function digitoVerificador(base: string): number {
  const soma = [...base].reduce(
    (acumulado, digito, indice) => acumulado + Number(digito) * (base.length + 1 - indice),
    0,
  );
  const resto = (soma * 10) % MODULO_DO_DIGITO;
  return resto % 10;
}

export function cpfValido(cpf: string): boolean {
  if (!CPF_COM_ONZE_DIGITOS.test(cpf) || CPF_COM_UM_SO_DIGITO.test(cpf)) return false;
  const primeiro = digitoVerificador(cpf.slice(0, 9));
  const segundo = digitoVerificador(cpf.slice(0, 9) + primeiro);
  return cpf.slice(9) === `${primeiro}${segundo}`;
}
