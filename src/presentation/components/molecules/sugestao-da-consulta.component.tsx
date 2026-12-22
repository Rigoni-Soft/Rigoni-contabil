import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";

type SugestaoDaConsultaProps = {
  consultadaEm: string | null;
  /** Lugar na grade de quem usa: a molécula não conhece a largura do formulário. */
  className?: string;
};

export function SugestaoDaConsulta({ consultadaEm, className }: SugestaoDaConsultaProps) {
  if (!consultadaEm) {
    return (
      <AvisoDeStatus
        tipo="atencao"
        legivel
        className={className}
        texto="A consulta do CNPJ não preencheu os dados. Preencha à mão."
      />
    );
  }
  return (
    <AvisoDeStatus
      tipo="sucesso"
      legivel
      className={className}
      texto={`Dados da consulta do CNPJ em ${consultadaEm}. Confira e corrija o que estiver diferente.`}
    />
  );
}
