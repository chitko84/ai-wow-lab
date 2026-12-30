"use client";
import { useCallback, useEffect, useRef, useState } from "react";
type RecognitionEvent = {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
};
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
declare global {
  interface Window {
    SpeechRecognition?: new () => Recognition;
    webkitSpeechRecognition?: new () => Recognition;
  }
}
export function useSpeech() {
  const [listening, setListening] = useState(false),
    [error, setError] = useState(""),
    [supported, setSupported] = useState(false);
  const rec = useRef<Recognition | null>(null);
  useEffect(() => {
    setSupported(
      !!(window.SpeechRecognition || window.webkitSpeechRecognition),
    );
    return () => {
      if (rec.current) {
        rec.current.onend = null;
        rec.current.onresult = null;
        rec.current.onerror = null;
        rec.current.abort();
      }
    };
  }, []);
  const start = useCallback((onText: (t: string) => void, lang = "en-US") => {
    setError("");
    const C = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!C) {
      setError("Speech recognition is unavailable. Type your message instead.");
      return;
    }
    rec.current?.abort();
    const r = new C();
    r.lang = lang;
    r.continuous = false;
    r.interimResults = false;
    r.onresult = (e) => {
      const text = Array.from(e.results)
        .map((x) => x[0].transcript)
        .join(" ");
      onText(text);
    };
    r.onerror = (e) => {
      setError(
        e.error === "not-allowed"
          ? "Microphone permission was denied. Enable it in browser settings or type instead."
          : `Speech recognition: ${e.error}. Try again or type instead.`,
      );
      setListening(false);
    };
    r.onend = () => setListening(false);
    try {
      r.start();
      rec.current = r;
      setListening(true);
    } catch {
      setError("The microphone could not start. Try again.");
    }
  }, []);
  return {
    start,
    stop: () => {
      rec.current?.stop();
      setListening(false);
    },
    listening,
    error,
    supported,
  };
}
export function speak(
  text: string,
  onStart?: () => void,
  onEnd?: () => void,
  lang = "en-US",
) {
  if (!("speechSynthesis" in window)) {
    onEnd?.();
    return false;
  }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  u.rate = 1;
  u.onstart = () => onStart?.();
  u.onend = () => onEnd?.();
  u.onerror = () => onEnd?.();
  speechSynthesis.speak(u);
  return true;
}
