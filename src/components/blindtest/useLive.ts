import { useEffect, useState } from "react";

const RETRY = 1000;

/** Follows the live state sent by the computer, and comes back by itself after a loss of Wi-Fi or a phone put to sleep. */
export function useLive<View>(url: string): { view: View | null; online: boolean } {
  const [view, setView] = useState<View | null>(null);
  const [online, setOnline] = useState(false);
  useEffect(() => {
    let source: EventSource | null = null;
    let retry: ReturnType<typeof setTimeout>;
    const open = () => {
      clearTimeout(retry);
      source?.close();
      source = new EventSource(url);
      source.onmessage = (event: MessageEvent<string>) => {
        setView(JSON.parse(event.data) as View);
        setOnline(true);
      };
      source.onerror = () => {
        setOnline(false);
        source?.close();
        retry = setTimeout(open, RETRY);
      };
    };
    const wake = () => { if (document.visibilityState === "visible") open(); };
    open();
    document.addEventListener("visibilitychange", wake);
    return () => {
      document.removeEventListener("visibilitychange", wake);
      clearTimeout(retry);
      source?.close();
    };
  }, [url]);
  return { view, online };
}
