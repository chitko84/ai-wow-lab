"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  AudioLines,
  Hand,
  Layers,
  Orbit,
  Sparkles,
  Activity,
  RotateCcw,
  ArrowUpRight,
} from "lucide-react";
import { Scene } from "@/components/scene-loader";
import { Button } from "@/components/ui/button";
import { useLab, type State } from "@/components/provider";
import { ChatPanel } from "./conversation";
import { AgentPanel, Recommendations, Onboarding } from "./intelligence";
import { features } from "./registry";
export function CommandCenter() {
  const { state, setState, hologram, setHologram, runs, record } = useLab(),
    [view, setView] = useState<"robot" | "orb">("robot"),
    [selected, setSelected] = useState(0),
    [tour, setTour] = useState(false);
  const reduced = useReducedMotion();
  const cats = ["Perception", "Language", "Simulation", "Spatial"];
  const counts = cats.map(
    (c) =>
      runs.filter((r) =>
        features.some((f) => f.id === r.feature && f.category === c),
      ).length,
  );
  useEffect(() => {
    if (state === "greeting" || state === "success") {
      const t = setTimeout(() => setState("idle"), 3500);
      return () => clearTimeout(t);
    }
  }, [state, setState]);
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">A SPACE FOR WHAT’S NEXT</p>
          <h1>Intelligence, with a little wonder.</h1>
          <p>
            Your companion for exploring the possible. Pick an experiment, ask a
            question, or just say hello.
          </p>
        </div>
        <Button variant="outline" onClick={() => setTour(true)}>
          <Sparkles size={16} />
          Take a tour
        </Button>
      </div>
      <div className="command-grid">
        <motion.section
          id="companion"
          className="companion-panel"
          initial={reduced ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="companion-top">
            <div className="row">
              <span className="badge">NOVA / 01</span>
              <span className="small-text muted">Your lab companion</span>
            </div>
            <span className="state-label">{state}</span>
          </div>
          <div className="scene-watermark">
            HELLO,
            <br />
            HUMAN.
          </div>
          <Scene kind={view} />
          <div className="scene-caption">
            PROCEDURAL 3D · DRAG TO ORBIT · SCROLL TO ZOOM
          </div>
          <div className="companion-bottom">
            <div>
              <h2>Curiosity looks good on you.</h2>
              <p>Try a wave. NOVA is paying attention.</p>
            </div>
            <div className="row">
              <Button
                size="icon"
                variant="outline"
                aria-label="Wave to NOVA"
                onClick={() => {
                  setState("greeting");
                  record({
                    feature: "character",
                    inputs: { action: "wave" },
                    outputs: { state: "greeting" },
                    note: "Procedural animation.",
                  });
                }}
              >
                <Hand size={18} />
              </Button>
              <Button
                size="icon"
                variant={hologram ? "secondary" : "outline"}
                aria-label="Toggle hologram"
                aria-pressed={hologram}
                onClick={() => setHologram(!hologram)}
              >
                <Layers size={18} />
              </Button>
              <Button
                size="icon"
                variant={view === "orb" ? "secondary" : "outline"}
                aria-label="Toggle reactive orb"
                aria-pressed={view === "orb"}
                onClick={() => setView(view === "robot" ? "orb" : "robot")}
              >
                <Orbit size={18} />
              </Button>
            </div>
          </div>
          <div
            className="state-controls"
            aria-label="Character animation states"
          >
            {(
              [
                "idle",
                "greeting",
                "listening",
                "thinking",
                "speaking",
                "success",
              ] as State[]
            ).map((s) => (
              <button
                key={s}
                onClick={() => setState(s)}
                aria-pressed={state === s}
                className={state === s ? "chosen" : ""}
              >
                {s}
              </button>
            ))}
          </div>
        </motion.section>
        <ChatPanel />
      </div>
      <div className="section-title">
        <div>
          <p className="eyebrow">EXPLORE THE SYSTEM</p>
          <h2>A few good places to start.</h2>
        </div>
        <Link href="/playground" className="text-link">
          All experiments <ArrowUpRight size={16} />
        </Link>
      </div>
      <div className="lower-grid">
        <motion.section
          id="analytics"
          className="panel analytics-panel"
          initial={reduced ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <div className="panel-heading">
            <div>
              <div className="row">
                <Activity size={18} />
                <h2>Spatial analytics</h2>
              </div>
              <p>Your recorded lab activity, in another dimension.</p>
            </div>
            <span className="badge neutral">Live local data</span>
          </div>
          <Scene
            kind="analytics"
            values={counts}
            selected={selected}
            onSelect={setSelected}
            compact
          />
          <div className="analytics-values">
            {cats.map((c, i) => (
              <button
                key={c}
                className={selected === i ? "selected" : ""}
                onClick={() => setSelected(i)}
              >
                <span>{c}</span>
                <strong>{counts[i]}</strong>
              </button>
            ))}
          </div>
          <p className="small-text muted">
            {counts[selected]} {cats[selected].toLowerCase()} runs · select a
            bar or category. Zero values use a small visible base.
          </p>
        </motion.section>
        <AgentPanel />
      </div>
      <Recommendations />
      <div className="feature-index">
        <div className="section-title">
          <h2>Command center capabilities</h2>
          <span className="small-text muted">Every control, within reach</span>
        </div>
        <div className="capability-list">
          {features
            .filter((f) => f.page === "/")
            .map((f) => (
              <button
                key={f.id}
                onClick={() => {
                  if (f.id === "onboarding") {
                    setTour(true);
                    return;
                  }
                  if (f.id === "hologram") setHologram(true);
                  if (f.id === "orb") setView("orb");
                  if (f.id === "avatar") setState("speaking");
                  document
                    .getElementById(
                      ["chat", "voice", "navigation", "avatar"].includes(f.id)
                        ? "chat"
                        : ["agent", "recommendations", "analytics"].includes(
                              f.id,
                            )
                          ? f.id
                          : "companion",
                    )
                    ?.scrollIntoView({
                      behavior: reduced ? "instant" : "smooth",
                      block: "center",
                    });
                }}
              >
                <span className="mono">{String(f.n).padStart(2, "0")}</span>
                <span>{f.name}</span>
                <span>{f.mode}</span>
              </button>
            ))}
        </div>
      </div>
      {tour && <Onboarding onClose={() => setTour(false)} />}
    </>
  );
}
