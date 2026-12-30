"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
export type State =
  | "idle"
  | "greeting"
  | "listening"
  | "thinking"
  | "speaking"
  | "success";
export type Run = {
  id: string;
  feature: string;
  at: string;
  inputs: Record<string, unknown>;
  outputs: Record<string, unknown>;
  note: string;
};
export type Message = { role: "user" | "assistant"; content: string };
type Context = {
  state: State;
  setState: (s: State) => void;
  hologram: boolean;
  setHologram: (b: boolean) => void;
  quality: boolean;
  setQuality: (b: boolean) => void;
  runs: Run[];
  record: (r: Omit<Run, "id" | "at">) => void;
  clearRuns: () => void;
  messages: Message[];
  setMessages: (m: Message[]) => void;
  storageError: string;
};
const C = createContext<Context | null>(null);
export function Provider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>("idle"),
    [hologram, setHologram] = useState(false),
    [quality, setQuality] = useState(true),
    [runs, setRuns] = useState<Run[]>([]),
    [messages, setMessages] = useState<Message[]>([]),
    [ready, setReady] = useState(false),
    [storageError, setStorageError] = useState("");
  useEffect(() => {
    try {
      const r = JSON.parse(localStorage.getItem("wow_runs") || "[]"),
        m = JSON.parse(localStorage.getItem("wow_chat") || "[]");
      if (Array.isArray(r))
        setRuns(
          r
            .filter(
              (x) =>
                x && typeof x.feature === "string" && x.inputs && x.outputs,
            )
            .slice(-100),
        );
      if (Array.isArray(m))
        setMessages(
          m
            .filter(
              (x) =>
                x &&
                ["user", "assistant"].includes(x.role) &&
                typeof x.content === "string",
            )
            .slice(-40),
        );
    } catch {
      setStorageError(
        "Saved data could not be read. This session still works.",
      );
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem("wow_runs", JSON.stringify(runs));
      localStorage.setItem("wow_chat", JSON.stringify(messages));
    } catch {
      setStorageError(
        "Storage is unavailable or full. This session will not persist.",
      );
    }
  }, [runs, messages, ready]);
  return (
    <C.Provider
      value={{
        state,
        setState,
        hologram,
        setHologram,
        quality,
        setQuality,
        runs,
        record: (r) =>
          setRuns((p) =>
            [
              ...p,
              { ...r, id: crypto.randomUUID(), at: new Date().toISOString() },
            ].slice(-100),
          ),
        clearRuns: () => setRuns([]),
        messages,
        setMessages,
        storageError,
      }}
    >
      {children}
    </C.Provider>
  );
}
export function useLab() {
  const c = useContext(C);
  if (!c) throw Error("Provider missing");
  return c;
}
