import { Opcao } from "@/presentation/components/atoms/opcao.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { CampoSelect } from "@/presentation/components/molecules/campo-select.component";
import {
  ConfirmacaoEmModal,
  type ConfirmacaoEmModalProps,
} from "@/presentation/components/molecules/confirmacao-em-modal.component";

export type PainelDeDelegacaoProps = Pick<
  ConfirmacaoEmModalProps,
  "painelId" | "pendente" | "erro" | "aoAbrir" | "aoFechar" | "aoConfirmar"
> & {
  lideres?: Array<{ id: string; rotulo: string }>;
  liderId: string;
  aoEscolher: (liderId: string) => void;
};

export function PainelDeDelegacao({
  lideres,
  liderId,
  aoEscolher,
  ...modal
}: PainelDeDelegacaoProps) {
  return (
    <ConfirmacaoEmModal
      {...modal}
      titulo="Delegar a confirmação"
      rotulo="Delegar"
      rotuloEmCurso="Delegando…"
      variante="outline"
      impedido={!liderId}
    >
      <Texto variante="corpo">
        A pessoa escolhida passa a poder confirmar ou devolver esta Ficha.
      </Texto>
      {lideres === undefined && !modal.erro ? (
        <Texto variante="apoio" role="status">
          Carregando os Líderes…
        </Texto>
      ) : lideres?.length === 0 ? (
        <Texto variante="apoio" role="status">
          Nenhum Líder disponível para receber a delegação.
        </Texto>
      ) : (
        <CampoSelect
          id={`${modal.painelId}-lider`}
          rotulo="Líder"
          value={liderId}
          onChange={(evento) => aoEscolher(evento.target.value)}
        >
          <Opcao value="">Escolha um Líder</Opcao>
          {(lideres ?? []).map(({ id, rotulo }) => (
            <Opcao key={id} value={id}>
              {rotulo}
            </Opcao>
          ))}
        </CampoSelect>
      )}
    </ConfirmacaoEmModal>
  );
}
