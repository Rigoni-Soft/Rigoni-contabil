import { formatarCnpj } from "@/presentation/lib/cnpj-mask";
import type { ClienteDoSocietarioDto } from "@/modules/clientes/application/ports/out/cliente-query.provider";
import { REGIME_LABEL } from "@/shared/kernel/regimes";

export function clienteParaOSocietario({ empresa, cnpj, regime }: ClienteDoSocietarioDto) {
  return { empresa, cnpj: formatarCnpj(cnpj), regime: REGIME_LABEL[regime] ?? regime };
}
