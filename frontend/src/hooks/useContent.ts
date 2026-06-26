import { useState, useEffect } from "react";
import type { Content } from "../types";

export function useContent(): {
  content: Content | null;
  loading: boolean;
  error: string | null;
} {
  const [content, setContent] = useState<Content | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/content.json")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data: Content) => {
        setContent(data);
        setLoading(false);
      })
      .catch((e: Error) => {
        setError(e.message);
        setLoading(false);
      });
  }, []);

  return { content, loading, error };
}
