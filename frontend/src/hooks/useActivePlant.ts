import { useContext } from "react";
import { ActivePlantContext, type ActivePlantContextValue } from "../context/ActivePlantContext";

export function useActivePlant(): ActivePlantContextValue {
  const ctx = useContext(ActivePlantContext);
  if (!ctx) {
    throw new Error("useActivePlant must be used inside <ActivePlantProvider>.");
  }
  return ctx;
}
