export function focarNoProximoQuadro(id: string): void {
  requestAnimationFrame(() => document.getElementById(id)?.focus());
}
