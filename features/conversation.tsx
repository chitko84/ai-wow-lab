"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  RotateCcw,
  AudioLines,
  LoaderCircle,
} from "lucide-react";
import { useLab } from "@/components/provider";
import { Button } from "@/components/ui/button";
import { callAI } from "@/lib/ai-client";
import { speak, useSpeech } from "@/lib/speech";
function localReply(text: string, count: number, previous: string) {
  const t = text.toLowerCase();
  if (/hello|hi\b|hey/.test(t))
    return "Hello! I’m NOVA. In local demo mode I can help you navigate the lab and explain its experiments. Try “what can I explore?”";
  if (/what.*(explore|do)|help|experiment/.test(t))
    return "Start with the digital twin to change a room’s conditions, the forecast studio to fit your own data, or the pocket universe to explore in 3D. Camera experiments require permission and model downloads.";
  if (/report|history|runs/.test(t))
    return `You have ${count} recorded experiments. Open Lab report in the playground to download their inputs, actual outputs and limitations.`;
  if (/private|privacy|camera/.test(t))
    return "Camera frames stay in your browser. MediaPipe models download only when you start. Browser speech recognition may use your browser vendor’s service. Connected chat sends the visible conversation to your configured provider after you press Send.";
  if (/model|forecast|prediction/.test(t))
    return "The forecast uses ordinary least-squares linear regression. The energy visualizer uses an explicit additive formula. Both expose their assumptions; neither is a trained general-purpose AI.";
  return `Local demo: I received “${text.slice(0, 180)}”. ${previous ? "I can see the earlier conversation, but this rule-based demo has limited responses. " : ""}Connect a server-side API key and switch to Connected AI for open-ended conversation. Try asking about experiments, privacy, or your report.`;
}
export function ChatPanel() {
  const lab = useLab(),
    router = useRouter(),
    speech = useSpeech();
  const [input, setInput] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [mode, setMode] = useState("demo"),
    [voice, setVoice] = useState(false),
    [confirmClear, setConfirmClear] = useState(false);
  const history = useRef<HTMLDivElement>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if ("speechSynthesis" in window) speechSynthesis.cancel();
    };
  }, []);
  useEffect(() => {
    history.current?.scrollTo({
      top: history.current.scrollHeight,
      behavior: "instant",
    });
  }, [lab.messages, busy]);
  useEffect(() => {
    if (speech.listening) lab.setState("listening");
    else if (lab.state === "listening") lab.setState("idle");
  }, [speech.listening]);
  async function send(raw = input) {
    const text = raw.trim();
    if (!text || busy) return;
    setInput("");
    setError("");
    const nav = text.toLowerCase().replace(/[.!?]/g, "").trim();
    if (nav === "open playground") {
      router.push("/playground");
      return;
    }
    if (nav === "return home") {
      router.push("/");
      return;
    }
    if (nav === "show analytics") {
      document
        .getElementById("analytics")
        ?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    const next = [
      ...lab.messages,
      { role: "user" as const, content: text },
    ].slice(-38);
    lab.setMessages(next);
    setBusy(true);
    lab.setState("thinking");
    try {
      const reply =
        mode === "demo"
          ? localReply(
              text,
              lab.runs.length,
              lab.messages.at(-1)?.content || "",
            )
          : (await callAI({ task: "chat", messages: next })).text;
      if (!mounted.current) return;
      lab.setMessages([...next, { role: "assistant", content: reply }]);
      lab.setState("idle");
      if (
        voice &&
        !speak(
          reply,
          () => lab.setState("speaking"),
          () => lab.setState("idle"),
        )
      )
        setError("Speech playback is unavailable; the reply is shown above.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed.");
      lab.setState("idle");
    } finally {
      if (mounted.current) setBusy(false);
    }
  }
  return (
    <section id="chat" className="panel chat-panel">
      <div className="panel-heading">
        <div>
          <h2>Talk to NOVA</h2>
          <p>A thought is a good place to start.</p>
        </div>
        <AudioLines size={22} className="muted" />
      </div>
      <div className="chat-mode">
        <label className="sr-only" htmlFor="chat-mode">
          Assistant mode
        </label>
        <select
          id="chat-mode"
          value={mode}
          onChange={(e) => setMode(e.target.value)}
        >
          <option value="demo">Local demo · rule-based</option>
          <option value="connected">Connected AI · sends conversation</option>
        </select>
        <button
          aria-label={
            voice ? "Disable spoken replies" : "Enable spoken replies"
          }
          aria-pressed={voice}
          className="button ghost icon-button"
          onClick={() => {
            setVoice(!voice);
            if (voice && "speechSynthesis" in window) {
              speechSynthesis.cancel();
              lab.setState("idle");
            }
          }}
        >
          {voice ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
      </div>
      <div ref={history} className="chat-history" aria-live="polite">
        {!lab.messages.length ? (
          <div className="chat-welcome">
            <span className="nova-mark">
              <AudioLines size={25} />
            </span>
            <h3>What are you curious about?</h3>
            <p>Ask about an experiment, or tell me what you want to explore.</p>
            <button onClick={() => send("What can I explore?")}>
              What can I explore?
            </button>
            <button onClick={() => send("How does the forecast work?")}>
              How does the forecast work?
            </button>
          </div>
        ) : (
          lab.messages.map((m, i) => (
            <div className={`message ${m.role}`} key={i}>
              <span>{m.role === "user" ? "YOU" : `NOVA`}</span>
              <p>{m.content}</p>
            </div>
          ))
        )}
        {busy && (
          <p className="typing">
            <LoaderCircle size={15} className="spin" />
            Thinking…
          </p>
        )}
      </div>
      {(error || speech.error) && (
        <p role="alert" className="notice error">
          {error || speech.error}
        </p>
      )}
      <form
        className="chat-input"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <input
          aria-label="Message NOVA"
          placeholder="Ask NOVA anything…"
          value={input}
          maxLength={6000}
          onChange={(e) => setInput(e.target.value)}
          disabled={busy}
        />
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label={speech.listening ? "Stop microphone" : "Start microphone"}
          disabled={busy}
          onClick={() =>
            speech.listening
              ? speech.stop()
              : speech.start((t) => {
                  setInput(t);
                  send(t);
                })
          }
        >
          {speech.listening ? <MicOff size={18} /> : <Mic size={18} />}
        </Button>
        <Button
          size="icon"
          aria-label="Send message"
          disabled={!input.trim() || busy}
        >
          <Send size={16} />
        </Button>
      </form>
      <p className="small-text muted">
        {speech.listening
          ? "Listening… speak one command or question."
          : "Mic uses browser recognition; audio may be processed by your browser vendor."}{" "}
        Mouth animation follows speech duration, with approximate movement.
      </p>
      <div className="row">
        <Button size="sm" variant="ghost" onClick={() => setConfirmClear(true)}>
          <RotateCcw size={13} />
          Clear chat
        </Button>
        {confirmClear && (
          <>
            <span className="small-text">Delete saved chat?</span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                lab.setMessages([]);
                setConfirmClear(false);
              }}
            >
              Delete
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setConfirmClear(false)}
            >
              Cancel
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
