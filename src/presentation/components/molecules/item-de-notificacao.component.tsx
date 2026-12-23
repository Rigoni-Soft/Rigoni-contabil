import { Caixa } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { cn } from "@/presentation/lib/utils";

export type NotificacaoDoSino = {
  id: string;
  titulo: string;
  detalhes?: string;
  quando: string;
  visto: boolean;
  href: string;
};

type ItemDeNotificacaoProps = {
  notificacao: NotificacaoDoSino;
  aoSelecionar: (notificacao: NotificacaoDoSino) => void;
};

export function ItemDeNotificacao({ notificacao, aoSelecionar }: ItemDeNotificacaoProps) {
  return (
    <Caixa
      como="button"
      type="button"
      data-visto={notificacao.visto}
      onClick={() => aoSelecionar(notificacao)}
      className={cn(
        "flex min-h-11 w-full items-center justify-between gap-3 rounded-md border px-3 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring",
        notificacao.visto
          ? "border-input bg-transparent text-muted-foreground"
          : "border-primary bg-accent font-medium text-foreground",
      )}
    >
      {!notificacao.visto && (
        <Caixa
          como="span"
          aria-hidden="true"
          className="size-2.5 shrink-0 rounded-full bg-primary"
        />
      )}
      <Caixa como="span" className="min-w-0 flex-1">
        {!notificacao.visto && (
          <Texto variante="somenteLeitor" como="span">
            novo:{" "}
          </Texto>
        )}
        <Texto como="span" variante="corpo" className="block break-words text-inherit">
          {notificacao.titulo}
        </Texto>
        {notificacao.detalhes && (
          <Texto como="span" variante="nota" className="block break-words">
            {notificacao.detalhes}
          </Texto>
        )}
        <Texto como="span" variante="nota" className="block">
          {notificacao.quando}
        </Texto>
      </Caixa>
      {notificacao.visto && (
        <Texto como="span" variante="rotulo" className="shrink-0 uppercase">
          visto
        </Texto>
      )}
    </Caixa>
  );
}
