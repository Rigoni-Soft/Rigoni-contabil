import { Texto } from "@/presentation/components/atoms/texto.component";
import {
  ConfirmacaoEmModal,
  type ConfirmacaoEmModalProps,
} from "@/presentation/components/molecules/confirmacao-em-modal.component";

type AlterarPapelProps = Pick<
  ConfirmacaoEmModalProps,
  "painelId" | "pendente" | "erro" | "aoAbrir" | "aoFechar" | "aoConfirmar"
> & {
  nome: string;
  papelAlvo: "lider_setor" | "funcionario";
};

const TEXTOS = {
  lider_setor: {
    rotulo: "Promover",
    emCurso: "Promovendo…",
    titulo: "Promover a Líder de setor",
    variante: "default",
    consequencia: (nome: string) => `${nome} passa a liderar o próprio Setor.`,
  },
  funcionario: {
    rotulo: "Rebaixar",
    emCurso: "Rebaixando…",
    titulo: "Rebaixar a Funcionário",
    variante: "outline",
    consequencia: (nome: string) =>
      `${nome} volta a ser Funcionário e o Setor fica sem Líder ativo.`,
  },
} as const;

export function AlterarPapel({ nome, papelAlvo, ...modal }: AlterarPapelProps) {
  const textos = TEXTOS[papelAlvo];
  return (
    <ConfirmacaoEmModal
      {...modal}
      titulo={textos.titulo}
      rotulo={textos.rotulo}
      rotuloEmCurso={textos.emCurso}
      variante={textos.variante}
    >
      <Texto variante="corpo">{textos.consequencia(nome)}</Texto>
    </ConfirmacaoEmModal>
  );
}
