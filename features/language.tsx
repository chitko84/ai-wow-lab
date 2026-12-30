"use client";
import { useEffect, useRef, useState } from "react";
import {
  Download,
  Mic,
  MicOff,
  Volume2,
  Upload,
  LoaderCircle,
  ScanText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLab } from "@/components/provider";
import { callAI } from "@/lib/ai-client";
import { speak, useSpeech } from "@/lib/speech";
import { summarize } from "@/lib/models";
export function Language({
  kind,
}: {
  kind: "translation" | "scanner" | "image";
}) {
  return kind === "translation" ? (
    <Translation />
  ) : kind === "scanner" ? (
    <Scanner />
  ) : (
    <ImageStudio />
  );
}
function Translation() {
  const [text, setText] = useState("Hello! Welcome to the laboratory."),
    [target, setTarget] = useState("Malay"),
    [source, setSource] = useState("en-US"),
    [result, setResult] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const speech = useSpeech(),
    lab = useLab();
  useEffect(
    () => () => {
      if ("speechSynthesis" in window) speechSynthesis.cancel();
    },
    [],
  );
  async function translate(t = text) {
    if (!t.trim()) return;
    setBusy(true);
    setError("");
    setResult("");
    try {
      const d = await callAI({ task: "translation", text: t, target });
      setResult(d.text);
      lab.record({
        feature: "translation",
        inputs: { text: t, target, source },
        outputs: { translation: d.text },
        note: "Sequential recognition → provider translation; not streaming. Text is saved locally in report history.",
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="work-grid">
      <div className="stack">
        <p className="notice">
          Sequential speech → text → translation. Pressing Translate sends this
          text to your configured provider. Browser recognition may use the
          browser vendor’s service.
        </p>
        <div className="two-fields">
          <label className="field">
            Speech language
            <select value={source} onChange={(e) => setSource(e.target.value)}>
              <option value="en-US">English</option>
              <option value="ms-MY">Malay</option>
              <option value="es-ES">Spanish</option>
              <option value="ja-JP">Japanese</option>
            </select>
          </label>
          <label className="field">
            Translate into
            <select value={target} onChange={(e) => setTarget(e.target.value)}>
              {[
                "Malay",
                "English",
                "Burmese",
                "Japanese",
                "Spanish",
                "French",
              ].map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="field">
          Text to translate
          <textarea
            value={text}
            maxLength={12000}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        <div className="row">
          <Button disabled={busy || !text.trim()} onClick={() => translate()}>
            {busy ? <LoaderCircle className="spin" size={16} /> : null}Translate
          </Button>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() =>
              speech.listening
                ? speech.stop()
                : speech.start((t) => {
                    setText(t);
                    translate(t);
                  }, source)
            }
          >
            {speech.listening ? <MicOff size={16} /> : <Mic size={16} />}{" "}
            {speech.listening ? "Stop listening" : "Speak & translate"}
          </Button>
        </div>
        {(error || speech.error) && (
          <p role="alert" className="notice error">
            {error || speech.error}
          </p>
        )}
      </div>
      <div className="result-surface">
        <span className="tiny-label">TRANSLATION / {target.toUpperCase()}</span>
        {result ? (
          <>
            <p className="translation-result">{result}</p>
            <Button
              variant="outline"
              onClick={() => {
                if (
                  !speak(
                    result,
                    undefined,
                    undefined,
                    (
                      {
                        Malay: "ms-MY",
                        English: "en-US",
                        Burmese: "my-MM",
                        Japanese: "ja-JP",
                        Spanish: "es-ES",
                        French: "fr-FR",
                      } as Record<string, string>
                    )[target],
                  )
                )
                  setError("Speech synthesis is unavailable.");
              }}
            >
              <Volume2 size={16} />
              Listen
            </Button>
            <p className="small-text muted">
              Voice availability depends on your browser and installed
              languages.
            </p>
          </>
        ) : (
          <p className="empty">
            {busy ? "Translating…" : "Your translation will appear here."}
          </p>
        )}
      </div>
    </div>
  );
}
function Scanner() {
  const [text, setText] = useState(""),
    [summary, setSummary] = useState(""),
    [busy, setBusy] = useState(false),
    [progress, setProgress] = useState(""),
    [error, setError] = useState("");
  const lab = useLab();
  const worker = useRef<import("tesseract.js").Worker | null>(null),
    alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      worker.current?.terminate();
    };
  }, []);
  async function upload(file?: File) {
    if (!file) return;
    setError("");
    setText("");
    setSummary("");
    if (file.size > 8 * 1024 * 1024) {
      setError("The file limit is 8 MB.");
      return;
    }
    if (
      !["text/plain", "image/png", "image/jpeg", "image/webp"].includes(
        file.type,
      )
    ) {
      setError(
        "Supported: TXT, PNG, JPEG and WebP. PDF and DOCX are not supported.",
      );
      return;
    }
    setBusy(true);
    try {
      if (file.type === "text/plain") {
        const s = await file.text();
        if (alive.current) setText(s.slice(0, 50000));
      } else {
        setProgress("Downloading local English OCR model…");
        const { createWorker } = await import("tesseract.js");
        worker.current = await createWorker("eng", 1, {
          logger: (m) => {
            if (alive.current)
              setProgress(
                `${m.status} ${Math.round((m.progress || 0) * 100)}%`,
              );
          },
        });
        if (!alive.current) {
          await worker.current.terminate();
          return;
        }
        const { data } = await worker.current.recognize(file);
        if (alive.current) setText(data.text.slice(0, 50000));
        await worker.current.terminate();
        worker.current = null;
        if (!data.text.trim())
          throw Error("No readable text found. Try a sharper image.");
      }
    } catch (e) {
      if (alive.current) setError((e as Error).message);
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  function generate() {
    const s = summarize(text);
    setSummary(s);
    lab.record({
      feature: "scanner",
      inputs: { characters: text.length },
      outputs: { summary: s },
      note: "Local frequency-ranked extractive summary. English OCR; selected text is saved locally in report history.",
    });
  }
  return (
    <div className="work-grid">
      <div className="stack">
        <p className="notice">
          Files stay in your browser. OCR downloads an English model from a CDN.
          Up to 8 MB; text is limited to 50,000 characters. Summaries are saved
          locally only when you click Summarize.
        </p>
        <label className="upload-zone">
          <Upload size={25} />
          <strong>Drop in a document image</strong>
          <span>PNG, JPEG, WebP or TXT · PDF/DOCX unsupported</span>
          <input
            type="file"
            aria-label="Upload document"
            accept="image/png,image/jpeg,image/webp,text/plain"
            disabled={busy}
            onChange={(e) => upload(e.target.files?.[0])}
          />
        </label>
        {busy && (
          <p role="status" className="notice">
            {progress || "Reading document…"}
          </p>
        )}
        <label className="field">
          Extracted text · or paste your own
          <textarea
            aria-label="Document text"
            value={text}
            maxLength={50000}
            onChange={(e) => setText(e.target.value)}
            rows={8}
          />
        </label>
        <Button onClick={generate} disabled={busy || !text.trim()}>
          <ScanText size={16} />
          Summarize locally
        </Button>
        {error && (
          <p role="alert" className="notice error">
            {error}
          </p>
        )}
      </div>
      <div className="result-surface">
        <span className="tiny-label">EXTRACTIVE SUMMARY</span>
        {summary ? (
          <p className="summary-result">{summary}</p>
        ) : (
          <p className="empty">
            The three highest-scoring sentences will appear here.
          </p>
        )}
        <p className="small-text muted">
          Frequency-ranked sentences are selected from the original. This is a
          transparent local algorithm, not an LLM summary.
        </p>
      </div>
    </div>
  );
}
function ImageStudio() {
  const [prompt, setPrompt] = useState(
      "An observatory suspended above a quiet green planet",
    ),
    [mode, setMode] = useState("demo"),
    [url, setUrl] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const lab = useLab();
  function demo() {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 768;
    const c = canvas.getContext("2d")!;
    let seed = Array.from(prompt).reduce(
      (s, x) => (s * 31 + x.charCodeAt(0)) >>> 0,
      0,
    );
    const rnd = () => {
      seed = (1664525 * seed + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const hue = Math.floor(rnd() * 360);
    const gradient = c.createLinearGradient(0, 0, 768, 768);
    gradient.addColorStop(0, `hsl(${hue},30%,10%)`);
    gradient.addColorStop(1, `hsl(${hue + 50},40%,28%)`);
    c.fillStyle = gradient;
    c.fillRect(0, 0, 768, 768);
    for (let i = 0; i < 28; i++) {
      c.beginPath();
      c.arc(rnd() * 768, rnd() * 768, rnd() * 170 + 12, 0, Math.PI * 2);
      c.strokeStyle = `hsla(${hue + rnd() * 80},70%,75%,${0.12 + rnd() * 0.4})`;
      c.lineWidth = 1 + rnd() * 3;
      c.stroke();
    }
    c.fillStyle = "#ffffffcc";
    c.font = "18px monospace";
    c.fillText("PROCEDURAL DEMO / NOT AI-GENERATED", 35, 718);
    return canvas.toDataURL("image/png");
  }
  async function generate() {
    setBusy(true);
    setError("");
    setUrl("");
    try {
      const image =
        mode === "demo"
          ? demo()
          : (await callAI({ task: "image", prompt })).image;
      setUrl(image);
      lab.record({
        feature: "image",
        inputs: { prompt, mode },
        outputs: {
          created: true,
          type:
            mode === "demo"
              ? "Seeded procedural canvas pattern"
              : "Provider-generated image",
        },
        note: "Report records generation metadata, not the image bytes. Download the image separately.",
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="work-grid">
      <div className="stack">
        <label className="field">
          Generation mode
          <select
            value={mode}
            onChange={(e) => {
              setMode(e.target.value);
              setUrl("");
            }}
          >
            <option value="demo">Procedural demo · not AI-generated</option>
            <option value="api">Connected image provider</option>
          </select>
        </label>
        <label className="field">
          Your prompt
          <textarea
            aria-label="Image prompt"
            value={prompt}
            maxLength={3000}
            onChange={(e) => setPrompt(e.target.value)}
          />
        </label>
        <p className="notice">
          {mode === "demo"
            ? "The prompt seeds an abstract geometric pattern. It does not interpret the scene you describe."
            : "Generate sends your prompt to the configured provider and may incur provider charges. Credentials stay server-side."}
        </p>
        <Button onClick={generate} disabled={busy || !prompt.trim()}>
          {busy ? <LoaderCircle size={16} className="spin" /> : null}
          {mode === "demo" ? "Create procedural demo" : "Generate image"}
        </Button>
        {error && (
          <p role="alert" className="notice error">
            {error}
          </p>
        )}
      </div>
      <div className="result-surface image-result">
        {url ? (
          <>
            <img
              src={url}
              alt={
                mode === "demo"
                  ? "Procedural abstract pattern; not AI-generated"
                  : prompt
              }
            />
            <span className="badge">
              {mode === "demo" ? "Procedural demo" : "Provider-generated"}
            </span>
            <a
              className="button outline"
              href={url}
              download="wow-lab-image.png"
              target="_blank"
              rel="noreferrer"
            >
              <Download size={16} />
              Save image
            </a>
          </>
        ) : (
          <p className="empty">
            {busy ? "Creating image…" : "Your image workspace is ready."}
          </p>
        )}
      </div>
    </div>
  );
}
