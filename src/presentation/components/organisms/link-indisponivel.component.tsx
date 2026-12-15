import { AvisoDeEncerramento } from "@/presentation/components/molecules/aviso-de-encerramento.component";

export function LinkIndisponivel({
  falhou = false,
  ref,
}: {
  falhou?: boolean;
  ref?: React.Ref<HTMLElement>;
}) {
  return (
    <AvisoDeEncerramento
      ref={ref}
      titulo={falhou ? "Não foi possível abrir o formulário" : "Este link não está mais disponível"}
      texto={
        falhou
          ? "Atualize a página em alguns instantes."
          : "Peça um novo link ao escritório, pelo mesmo canal em que recebeu este."
      }
    />
  );
}
