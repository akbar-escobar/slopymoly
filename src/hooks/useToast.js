import { useCallback, useEffect, useState } from "react";

export function useToast() {
  const [message, setMessage] = useState("");
  const showToast = useCallback((nextMessage) => setMessage(nextMessage), []);
  useEffect(() => {
    if (!message) return undefined;
    const timer = window.setTimeout(() => setMessage(""), 2800);
    return () => window.clearTimeout(timer);
  }, [message]);
  return { message, showToast, clearToast: () => setMessage("") };
}