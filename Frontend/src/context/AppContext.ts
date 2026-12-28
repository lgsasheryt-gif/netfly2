import { useOutletContext } from "react-router-dom";
import type { Profile } from "../lib/types";

export interface AppContext {
  activeProfileId: string;
  profilePin: string;
  activeProfile: Profile | undefined;
  profileHeaders: Record<string, string>;
  reloadProfiles: () => Promise<void>;
}

export function useAppContext(): AppContext {
  return useOutletContext<AppContext>();
}

export function useOptionalAppContext(): AppContext | undefined {
  return useOutletContext<AppContext | undefined>();
}
