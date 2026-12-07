import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import {
  ConfirmacaoEmModal,
  type ConfirmacaoEmModalProps,
} from "@/presentation/components/molecules/confirmacao-em-modal.component";
import { ContagensDoBloqueio } from "@/presentation/components/molecules/contagens-do-bloqueio.component";

type DesativarUsuarioProps = Pick<
  ConfirmacaoEmModalProps,
  "painelId" | "pendente" | "erro" | "aoAbrir" | "aoFechar" | "aoConfirmar"
> & {
  nome: string;
  ehLider: boolean;
  desativacaoPendente: boolean;
  contagens?: { clientesSoltos: number; atendimentosDevolvidos: number };
  falhaNasContagens?: string;
};

export function DesativarUsuario({
  nome,
  ehLider,
  desativacaoPendente,
  contagens,
  falhaNasContagens,
  ...modal
}: DesativarUsuarioProps) {
  return (
    <ConfirmacaoEmModal
      {...modal}
      titulo={desativacaoPendente ? "Concluir desativação" : "Desativar pessoa"}
      rotulo={desativacaoPendente ? "Concluir desativação" : "Desativar"}
      rotuloEmCurso="Desativando…"
      variante="destructive"
      impedido={!contagens}
    >
      <Texto variante="corpo">{nome} deixa de acessar o sistema. O histórico é preservado.</Texto>
      {contagens && (
        <ContagensDoBloqueio
          contagens={[
            { rotulo: "Clientes que ficam sem responsável", quantidade: contagens.clientesSoltos },
            {
              rotulo: "Atendimentos devolvidos à espera",
              quantidade: contagens.atendimentosDevolvidos,
            },
          ]}
        />
      )}
      {!contagens && !falhaNasContagens && (
        <Texto variante="apoio" role="status">
          Carregando contagens…
        </Texto>
      )}
      {falhaNasContagens && <AvisoDeStatus tipo="erro" legivel texto={falhaNasContagens} />}
      {ehLider && !desativacaoPendente && (
        <AvisoDeStatus tipo="atencao" legivel texto="O Setor ficará sem Líder ativo." />
      )}
    </ConfirmacaoEmModal>
  );
}
