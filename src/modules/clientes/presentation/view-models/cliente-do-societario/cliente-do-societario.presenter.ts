import type { ClienteDoSocietarioDto } from "@/modules/clientes/application/dtos/cliente-do-societario.dto";
import { formatarCnpj } from "@/shared/kernel/cnpj";
import { REGIME_LABEL } from "@/shared/kernel/regimes";

export function clienteParaOSocietario({ empresa, cnpj, regime }: ClienteDoSocietarioDto) {
  return { empresa, cnpj: formatarCnpj(cnpj), regime: REGIME_LABEL[regime] ?? regime };
}
