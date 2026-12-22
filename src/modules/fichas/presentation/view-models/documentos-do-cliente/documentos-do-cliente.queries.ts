import { useMutation } from "@tanstack/react-query";

import { anexarDocumentoDoClienteAction } from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

export function useAnexarDocumentoDoClienteMutation() {
  return useMutation({ mutationFn: anexarDocumentoDoClienteAction });
}
