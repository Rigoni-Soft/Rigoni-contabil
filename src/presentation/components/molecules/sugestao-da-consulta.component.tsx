import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";

type SugestaoDaConsultaProps = {
  /** Quando o sistema consultou o CNPJ (ISO). Sem ele, a consulta não preencheu nada. */
  consultaEm?: string;
};

const FORMATO_ISO = /^(\d{4})-(\d{2})-(\d{2})/;

function diaEMes(iso: string): string | null {
  const achado = FORMATO_ISO.exec(iso);
  return achado ? `${achado[3]}/${achado[2]}` : null;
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
