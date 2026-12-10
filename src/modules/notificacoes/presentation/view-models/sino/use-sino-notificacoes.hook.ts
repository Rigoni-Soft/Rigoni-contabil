import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import { abrirModal, fecharModal } from "@/presentation/lib/modal-por-id";
import { marcarNotificacaoVistaAction } from "@/modules/notificacoes/presentation/view-models/sino/notificacoes.actions";
import {
  anuncioDeNotificacoes,
  notificacaoParaView,
  type NotificacaoDoSino,
} from "@/modules/notificacoes/presentation/view-models/sino/notificacoes.presenter";
import {
  notificacoesKeys,
  useContadorDeNotificacoesQuery,
  useListaDeNotificacoesQuery,
} from "@/modules/notificacoes/presentation/view-models/sino/notificacoes.queries";

export function useSinoNotificacoes(painelId: string, usuarioId: string) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [abriu, setAbriu] = useState(false);
  const [anuncio, setAnuncio] = useState("");
  const contadorAnterior = useRef<number | null>(null);
  const contador = useContadorDeNotificacoesQuery(usuarioId);
  const lista = useListaDeNotificacoesQuery(usuarioId, abriu);
  const { refetch: recontar } = contador;

  useEffect(() => {
    void recontar({ cancelRefetch: false });
  }, [pathname, recontar]);

  const naoVistos = contador.data;
  useEffect(() => {
    if (naoVistos === undefined) return;
    const antes = contadorAnterior.current;
    contadorAnterior.current = naoVistos;
    if (antes === null) return;
    setAnuncio(naoVistos > antes ? anuncioDeNotificacoes(naoVistos) : "");
  }, [naoVistos]);

  return {
    contador: contador.data ?? 0,
    anuncio,
    notificacoes: (lista.data?.pages ?? []).flatMap((pagina) =>
      pagina.itens.map(notificacaoParaView),
    ),
    estado: lista.isError
      ? ("erro" as const)
      : lista.isPending
        ? ("carregando" as const)
        : ("pronto" as const),
    temMais: lista.hasNextPage,
    carregandoMais: lista.isFetchingNextPage,
    aoAbrir: () => {
      if (abriu) void lista.refetch();
      setAbriu(true);
      abrirModal(painelId);
    },
    aoFechar: () => fecharModal(painelId),
    aoCarregarMais: () => void lista.fetchNextPage(),
    aoTentarDeNovo: () => void lista.refetch(),
    aoSelecionar: async (notificacao: NotificacaoDoSino) => {
      fecharModal(painelId);
      if (!notificacao.visto) {
        try {
          const resultado = await marcarNotificacaoVistaAction(notificacao.id);
          if (!resultado.ok) {
            console.error("Falha ao marcar a Notificação como vista", resultado.error);
          }
        } catch (falha) {
          console.error("Falha ao marcar a Notificação como vista", falha);
        }
      }
      router.push(notificacao.href);
      await queryClient.invalidateQueries({ queryKey: notificacoesKeys.todos(usuarioId) });
    },
  };
}
