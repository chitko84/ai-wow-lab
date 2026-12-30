"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { Check, Workflow, Play, X, Sparkles } from "lucide-react";
import { useLab } from "@/components/provider";
import { Button } from "@/components/ui/button";
import { forecast, demoSeries } from "@/lib/models";
import { features } from "./registry";
import { Scene } from "@/components/scene-loader";
export function AgentPanel() {
  const lab = useLab(),
    [request, setRequest] = useState(
      "Summarize my lab and forecast sample demand",
    ),
    [steps, setSteps] = useState<string[]>([]),
    [status, setStatus] = useState("idle"),
    [confirm, setConfirm] = useState(false);
  function plan() {
    const s: string[] = [];
    if (/summari|activity|lab|report/i.test(request))
      s.push("Read local experiment history", "Summarize recorded runs");
    if (/forecast|predict|demand/i.test(request))
      s.push(
        "Fit a trend to the labeled sample dataset",
        "Calculate four forecast points",
      );
    if (/clear|delete|erase/i.test(request))
      s.push("Request confirmation to clear experiment history");
    setSteps(s);
    setStatus(s.length ? "planned" : "unsupported");
  }
  async function run() {
    setStatus("running");
    const output: Record<string, unknown> = {};
    if (steps.some((s) => s.startsWith("Read"))) {
      output.recordedRuns = lab.runs.length;
      output.byFeature = lab.runs.reduce<Record<string, number>>(
        (a, r) => ({ ...a, [r.feature]: (a[r.feature] || 0) + 1 }),
        {},
      );
    }
    if (steps.some((s) => s.startsWith("Fit")))
      output.forecast = forecast(demoSeries).predictions.map(
        (n) => +n.toFixed(2),
      );
    lab.record({
      feature: "agent",
      inputs: { request, approvedTools: steps },
      outputs: output,
      note: "Deterministic keyword planner and allowlisted local tools. Forecast uses a labeled synthetic sample.",
    });
    setSteps((s) => [...s, `Result: ${JSON.stringify(output)}`]);
    if (steps.some((s) => s.startsWith("Request"))) setConfirm(true);
    setStatus("done");
    lab.setState("success");
  }
  return (
    <section id="agent" className="panel agent-panel">
      <div className="panel-heading">
        <div>
          <div className="row">
            <Workflow size={18} />
            <h2>One request. A few useful steps.</h2>
          </div>
          <p>Bounded agent · deterministic tool selection</p>
        </div>
      </div>
      <label className="field">
        Give the agent a task
        <textarea
          aria-label="Agent task"
          value={request}
          onChange={(e) => {
            setRequest(e.target.value);
            setStatus("idle");
            setSteps([]);
          }}
        />
      </label>
      <div className="agent-steps">
        {steps.length ? (
          steps.map((s, i) => (
            <div key={i}>
              <span>{status === "done" ? <Check size={12} /> : i + 1}</span>
              <p>{s}</p>
            </div>
          ))
        ) : (
          <p className="small-text">
            Available tools: summarize history, forecast sample demand, and
            clear history with confirmation.
          </p>
        )}
      </div>
      {status === "unsupported" && (
        <p role="alert" className="notice error">
          No approved tool matches. Try “summarize my lab” or “forecast demand”.
        </p>
      )}
      <div className="row">
        <Button
          variant="outline"
          onClick={plan}
          disabled={!request.trim() || status === "running"}
        >
          Preview plan
        </Button>
        <Button onClick={run} disabled={status !== "planned"}>
          <Play size={14} />
          Run approved tools
        </Button>
      </div>
      {confirm && (
        <div className="notice stack">
          <p>Clear all saved experiment results? This cannot be undone.</p>
          <div className="row">
            <Button
              size="sm"
              onClick={() => {
                lab.clearRuns();
                setConfirm(false);
                setSteps([
                  "Experiment history cleared with your confirmation.",
                ]);
              }}
            >
              Confirm deletion
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setConfirm(false)}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
export function Recommendations() {
  const [interest, setInterest] = useState("Simulation"),
    [camera, setCamera] = useState(false);
  const list = features
    .filter((f) => f.page === "/playground")
    .map((f) => ({
      f,
      score:
        (f.category === interest ? 5 : 0) +
        (f.mode === "Simulation" || f.mode === "Local 3D" ? 2 : 0) +
        (!camera && f.category === "Perception" ? -20 : 0),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
  return (
    <section id="recommendations" className="recommendations">
      <div className="section-title">
        <div>
          <p className="eyebrow">FOLLOW THE THREAD</p>
          <h2>Find your next experiment.</h2>
        </div>
        <span className="badge neutral">Explainable matching</span>
      </div>
      <div className="recommendation-controls">
        <label className="field">
          I’m interested in
          <select
            value={interest}
            onChange={(e) => setInterest(e.target.value)}
          >
            {[
              "Simulation",
              "Perception",
              "Spatial",
              "Language",
              "Creative",
            ].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="row small-text">
          <input
            type="checkbox"
            checked={camera}
            onChange={(e) => setCamera(e.target.checked)}
          />
          Include camera experiments
        </label>
      </div>
      <div className="recommendation-grid">
        {list.map(({ f, score }) => (
          <Link
            href={`/playground?experiment=${f.id}`}
            key={f.id}
            className="recommendation"
          >
            <span className="mono">
              {String(f.n).padStart(2, "0")} / {f.category}
            </span>
            <h3>{f.name}</h3>
            <p>{f.description}</p>
            <small>
              {f.category === interest
                ? "Matches your interest"
                : "Works as a local spatial or simulation experiment"}{" "}
              · score {score}
            </small>
          </Link>
        ))}
      </div>
    </section>
  );
}
export function Onboarding({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(0),
    lab = useLab();
  const steps = [
    {
      title: "Meet NOVA.",
      text: "Move your pointer across the scene and try the wave button. NOVA follows your attention.",
      target: "companion",
    },
    {
      title: "Think out loud.",
      text: "Use local demo chat immediately, or connect your provider. Mic input is optional.",
      target: "chat",
    },
    {
      title: "Make a little discovery.",
      text: "Open the playground. Each experiment states its model, inputs and limitations. Save a run and export it in Lab report.",
      target: "recommendations",
    },
  ];
  useEffect(() => {
    const el = document.getElementById(steps[step].target);
    el?.classList.add("tour-target");
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    return () => el?.classList.remove("tour-target");
  }, [step]);
  function next() {
    if (step < 2) {
      setStep(step + 1);
      lab.setState(step === 0 ? "listening" : "success");
    } else onClose();
  }
  return (
    <Dialog.Root open onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="tour-dialog">
          <Dialog.Title>{steps[step].title}</Dialog.Title>
          <Dialog.Description>{steps[step].text}</Dialog.Description>
          <p className="eyebrow">STEP {step + 1} / 3</p>
          <Scene
            kind="robot"
            compact
            state={
              step === 0 ? "greeting" : step === 1 ? "listening" : "success"
            }
          />
          <div className="tour-highlight">
            <Sparkles size={30} />
            <span>
              {steps[step].target === "companion"
                ? "NOVA · Character controls"
                : steps[step].target === "chat"
                  ? "NOVA · Conversation"
                  : "LAB · Experiment workspaces"}
            </span>
          </div>
          <div className="row">
            <Button
              onClick={() => {
                onClose();
                document
                  .getElementById(steps[step].target)
                  ?.scrollIntoView({ behavior: "smooth", block: "center" });
                lab.setState("greeting");
              }}
            >
              Try this now
            </Button>
            <Button variant="outline" onClick={next}>
              {step < 2 ? "Next" : "Finish tour"}
            </Button>
          </div>
          <Dialog.Close asChild>
            <button className="dialog-close" aria-label="Close tour">
              <X size={19} />
            </button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
