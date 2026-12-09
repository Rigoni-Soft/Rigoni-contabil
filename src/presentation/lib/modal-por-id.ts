const modal = (id: string) => document.getElementById(id) as HTMLDialogElement | null;

export function abrirModal(id: string): void {
  const dialogo = modal(id);
  if (dialogo && !dialogo.open) dialogo.showModal();
}

export function fecharModal(id: string): void {
  modal(id)?.close();
}
