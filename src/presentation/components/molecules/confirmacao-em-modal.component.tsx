import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { PainelModal } from "@/presentation/components/molecules/painel-modal.component";
import { Button } from "@/presentation/components/ui/button";

export type ConfirmacaoEmModalProps = {
  painelId: string;
  titulo: string;
  rotulo: string;
  rotuloEmCurso: string;
  variante: "default" | "outline" | "destructive";
  pendente: boolean;
  impedido?: boolean;
  dicaDoImpedimento?: string;
  erro?: string;
  aoAbrir?: () => void;
  aoFechar: () => void;
  aoConfirmar: () => void;
  children: React.ReactNode;
};

export type ConfirmacaoControlada = Pick<
  ConfirmacaoEmModalProps,
  "painelId" | "pendente" | "erro" | "aoAbrir" | "aoFechar" | "aoConfirmar"
>;

export function ConfirmacaoEmModal({
  painelId,
  titulo,
  rotulo,
  rotuloEmCurso,
  variante,
  pendente,
  impedido = false,
  dicaDoImpedimento,
  erro,
  aoAbrir,
  aoFechar,
  aoConfirmar,
  children,
}: ConfirmacaoEmModalProps) {
  const bloqueado = pendente || impedido;
  const dica = impedido && !pendente ? dicaDoImpedimento : undefined;
  const descricao = erro ? `${painelId}-erro` : dica ? `${painelId}-dica` : undefined;
  return (
    <>
      {aoAbrir && (
        <Button type="button" variant={variante} aria-haspopup="dialog" onClick={aoAbrir}>
          {rotulo}
        </Button>
      )}
      <PainelModal
        painelId={painelId}
        titulo={titulo}
        rotuloDoFechar={`Fechar: ${titulo}`}
        aoFechar={aoFechar}
        bloqueado={pendente}
      >
        <Pilha espaco="formulario" className="min-h-0 flex-1 overflow-auto p-4">
          {children}
          {erro && <AvisoDeStatus id={`${painelId}-erro`} tipo="erro" legivel texto={erro} />}
          {dica && (
            <Texto variante="apoio" id={`${painelId}-dica`}>
              {dica}
            </Texto>
          )}
          <Linha espaco={3} quebra justificar="fim">
            <Button
              type="button"
              variant="outline"
              aria-disabled={pendente || undefined}
              onClick={pendente ? undefined : aoFechar}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant={variante}
              aria-disabled={bloqueado || undefined}
              aria-busy={pendente || undefined}
              aria-describedby={descricao}
              onClick={bloqueado ? undefined : aoConfirmar}
            >
              {pendente ? rotuloEmCurso : `Confirmar: ${rotulo.toLowerCase()}`}
            </Button>
          </Linha>
        </Pilha>
      </PainelModal>
    </>
  );
}
