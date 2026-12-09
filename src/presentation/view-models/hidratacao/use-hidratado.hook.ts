import { useSyncExternalStore } from "react";

const nuncaNotifica = () => () => undefined;

export function useHidratado() {
  return useSyncExternalStore(
    nuncaNotifica,
    () => true,
    () => false,
  );
}
