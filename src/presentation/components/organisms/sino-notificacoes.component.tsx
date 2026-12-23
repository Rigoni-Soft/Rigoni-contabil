import { Bell } from "lucide-react";

import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { Caixa, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import {
  ItemDeNotificacao,
  type NotificacaoDoSino,
} from "@/presentation/components/molecules/item-de-notificacao.component";
import { PainelModal } from "@/presentation/components/molecules/painel-modal.component";
import { Button } from "@/presentation/components/ui/button";
import { cn } from "@/presentation/lib/utils";

type SinoNotificacoesProps = {
  painelId: string;
  contador: number;
  anuncio: string;
  notificacoes: NotificacaoDoSino[];
  estado: "carregando" | "erro" | "pronto";
  temMais: boolean;
  carregandoMais: boolean;
  aoAbrir: () => void;
  aoFechar: () => void;
  aoSelecionar: (notificacao: NotificacaoDoSino) => void;
  aoCarregarMais: () => void;
  aoTentarDeNovo: () => void;
};

const TETO_DO_SELO = 99;

export function SinoNotificacoes({
  painelId,
  contador,
  anuncio,
  notificacoes,
  estado,
  temMais,
  carregandoMais,
  aoAbrir,
  aoFechar,
  aoSelecionar,
  aoCarregarMais,
  aoTentarDeNovo,
}: SinoNotificacoesProps) {
  const destaque = contador > 0;
  return (
    <>
      <Texto variante="somenteLeitor" como="span" role="status">
        {anuncio}
      </Texto>
      <Button
        type="button"
        variant="outline"
        onClick={aoAbrir}
        aria-label={destaque ? `Notificações, ${contador} não vistas` : "Notificações"}
        className={cn(
          "relative size-12 shrink-0 rounded-full pointer-coarse:size-12",
          destaque && "border-primary bg-primary text-primary-foreground hover:bg-primary/90",
        )}
      >
        <Bell aria-hidden="true" className="size-6" />
        {destaque && (
          <Caixa
            como="span"
            data-testid="selo-notificacoes"
            aria-hidden="true"
            className="absolute -top-1 -right-1 flex min-w-6 items-center justify-center rounded-full border-2 border-background bg-destructive px-1 text-xs font-bold text-destructive-foreground"
          >
            {contador > TETO_DO_SELO ? `${TETO_DO_SELO}+` : contador}
          </Caixa>
        )}
      </Button>
      <PainelModal
        painelId={painelId}
        titulo="Notificações"
        rotuloDoFechar="Fechar notificações"
        aoFechar={aoFechar}
      >
        <Pilha espaco={2} className="min-h-0 flex-1 overflow-auto p-3">
          {estado === "erro" && (
            <>
              <AvisoDeStatus
                tipo="erro"
                legivel
                texto="Não foi possível carregar as notificações."
              />
              <Button type="button" variant="outline" onClick={aoTentarDeNovo}>
                Tentar de novo
              </Button>
            </>
          )}
          {estado === "carregando" && (
            <Texto variante="apoio" role="status">
              Carregando…
            </Texto>
          )}
          {estado === "pronto" && notificacoes.length === 0 && (
            <Texto variante="apoio">Nenhuma notificação.</Texto>
          )}
          {notificacoes.map((notificacao) => (
            <ItemDeNotificacao
              key={notificacao.id}
              notificacao={notificacao}
              aoSelecionar={aoSelecionar}
            />
          ))}
          {temMais && (
            <Button
              type="button"
              variant="outline"
              disabled={carregandoMais}
              onClick={aoCarregarMais}
            >
              Carregar mais
            </Button>
          )}
        </Pilha>
      </PainelModal>
    </>
  );
}
