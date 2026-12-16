import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";

type SugestaoDaConsultaProps = {
  consultadaEm: string | null;
};

export function SugestaoDaConsulta({ consultadaEm }: SugestaoDaConsultaProps) {
  if (!consultadaEm) {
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
      texto={`Dados da consulta do CNPJ em ${consultadaEm}. Confira e corrija o que estiver diferente.`}
    />
  );
}
