import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { formatarDataIso, FORMATO_DATA_ISO } from "@/shared/kernel/data-iso";

type SugestaoDaConsultaProps = {
  consultaEm?: string;
};

function diaEMes(iso: string): string | null {
  const dia = iso.slice(0, 10);
  return FORMATO_DATA_ISO.test(dia) ? formatarDataIso(dia).slice(0, 5) : null;
}

export function SugestaoDaConsulta({ consultaEm }: SugestaoDaConsultaProps) {
  const quando = consultaEm ? diaEMes(consultaEm) : null;
  if (!quando) {
    return (
      <AvisoDeStatus
        tipo="atencao"
        legivel
        className="sm:col-span-2 lg:col-span-4"
        texto="A consulta do CNPJ não preencheu os dados. Preencha à mão."
      />
    );
  }
  return (
    <AvisoDeStatus
      tipo="sucesso"
      legivel
      className="sm:col-span-2 lg:col-span-4"
      texto={`Dados da consulta do CNPJ em ${quando}. Confira e corrija o que estiver diferente.`}
    />
  );
}
