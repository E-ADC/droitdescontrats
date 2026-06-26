import { createContext, useContext } from "react";
import type { Content } from "../types";

export const ContentContext = createContext<Content | null>(null);

export function useContentContext(): Content | null {
  return useContext(ContentContext);
}
