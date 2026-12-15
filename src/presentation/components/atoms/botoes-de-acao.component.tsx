import { Check, LoaderCircle, Pencil, Trash2, X, type LucideIcon } from "lucide-react";

import { Button } from "@/presentation/components/ui/button";

// Botões de ação do produto: cor e ícone são da ação, não de quem a usa
// (verde confirma, vermelho descarta, neutro abre a edição; DESIGN.md).
type BotaoDeAcaoProps = Omit<React.ComponentProps<typeof Button>, "variant" | "size"> & {
  /** `texto` mostra o rótulo; `icone` mostra só o ícone e leva o rótulo em aria-label e title. */
  modo?: "texto" | "icone";
  /** Texto do botão (modo texto) ou nome acessível (modo ícone). */
  rotulo?: string;
  /** Texto enquanto `ocupado` (modo texto). */
  rotuloOcupado?: string;
  /** Ação em andamento: fica focável, `aria-disabled` e `aria-busy`, gira o ícone, e o clique não faz nada. */
  ocupado?: boolean;
  /** Bloqueio por regra (sem ação em andamento): só `aria-disabled`, sem `aria-busy` nem giro. */
  bloqueado?: boolean;
  /** Altura do botão de texto; no modo ícone o tamanho é sempre o mesmo. */
  tamanho?: "default" | "sm";
};

type Estilo = {
  variant: "default" | "destructive" | "outline";
  /** Sem ícone próprio, a ação só existe no modo texto. */
  Icone?: LucideIcon;
  rotuloPadrao: string;
};

function criarBotaoDeAcao({ variant, Icone, rotuloPadrao }: Estilo) {
  return function BotaoDeAcao({
    modo = "texto",
    rotulo = rotuloPadrao,
    rotuloOcupado,
    ocupado,
    bloqueado,
    tamanho = "default",
    type = "button",
    onClick,
    children,
    ...props
  }: BotaoDeAcaoProps) {
    const icone = modo === "icone";
    const girando = ocupado && variant === "default";
    const Glifo = girando ? LoaderCircle : Icone;
    return (
      <Button
        type={type}
        variant={variant}
        size={icone ? "icon-sm" : tamanho}
        aria-disabled={ocupado || bloqueado || undefined}
        aria-busy={ocupado || undefined}
        aria-label={icone ? rotulo : undefined}
        title={icone ? rotulo : undefined}
        onClick={(evento) => {
          if (ocupado || bloqueado) {
            evento.preventDefault();
            return;
          }
          onClick?.(evento);
        }}
        {...props}
      >
        {icone ? (
          Glifo && (
            <Glifo
              className={ocupado ? "size-4 motion-safe:animate-spin" : "size-4"}
              aria-hidden="true"
            />
          )
        ) : (
          <>
            {girando && <LoaderCircle className="motion-safe:animate-spin" aria-hidden="true" />}
            {children ?? (ocupado && rotuloOcupado ? rotuloOcupado : rotulo)}
          </>
        )}
      </Button>
    );
  };
}

export const BotaoSalvar = criarBotaoDeAcao({
  variant: "default",
  Icone: Check,
  rotuloPadrao: "Salvar",
});
export const BotaoCancelar = criarBotaoDeAcao({
  variant: "destructive",
  Icone: X,
  rotuloPadrao: "Cancelar",
});
export const BotaoExcluir = criarBotaoDeAcao({
  variant: "destructive",
  Icone: Trash2,
  rotuloPadrao: "Remover",
});
/** Ação neutra de texto (contorno), sem ícone: "Enviar ao ADM", "Revogar delegação". */
export const BotaoNeutro = criarBotaoDeAcao({
  variant: "outline",
  rotuloPadrao: "Continuar",
});
export const BotaoEditar = criarBotaoDeAcao({
  variant: "outline",
  Icone: Pencil,
  rotuloPadrao: "Editar",
});
