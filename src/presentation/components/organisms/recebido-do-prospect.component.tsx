import { AvisoDeEncerramento } from "@/presentation/components/molecules/aviso-de-encerramento.component";

export function RecebidoDoProspect({ ref }: { ref?: React.Ref<HTMLElement> }) {
  return (
    <AvisoDeEncerramento
      ref={ref}
      role="status"
      titulo="Recebido"
      texto="A sua ficha chegou ao escritório. Vamos conferir os dados e falar com você pelo contato que informou. Pode fechar esta página."
    />
  );
}
