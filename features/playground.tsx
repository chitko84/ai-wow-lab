"use client";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  Search,
  ScanEye,
  AudioLines,
  ScanFace,
  Globe2,
  ScanText,
  ImagePlus,
  Box,
  ChartNoAxesCombined,
  Hand,
  MapPin,
  SlidersHorizontal,
  GitBranch,
  FileDown,
  X,
  RotateCcw,
  Maximize2,
} from "lucide-react";
import dynamic from "next/dynamic";
import { features, type FeatureId } from "./registry";
import { Button } from "@/components/ui/button";
const loading = () => <p className="empty">Loading experiment…</p>;
const Camera = dynamic(() => import("./perception").then((m) => m.Perception), {
  ssr: false,
  loading,
});
const Language = dynamic(() => import("./language").then((m) => m.Language), {
  ssr: false,
  loading,
});
const Simulations = dynamic(
  () => import("./simulations").then((m) => m.Simulations),
  { ssr: false, loading },
);
const Report = dynamic(() => import("./report").then((m) => m.Report), {
  ssr: false,
  loading,
});
const icons = [
  ScanEye,
  AudioLines,
  ScanFace,
  Globe2,
  ScanText,
  ImagePlus,
  Box,
  ChartNoAxesCombined,
  Hand,
  MapPin,
  SlidersHorizontal,
  GitBranch,
  FileDown,
];
const list = features.filter((f) => f.page === "/playground");
export function Playground() {
  const [query, setQuery] = useState(""),
    [category, setCategory] = useState("All experiments"),
    [active, setActive] = useState<FeatureId | null>(null),
    [reset, setReset] = useState(0),
    [expanded, setExpanded] = useState(false);
  const reduced = useReducedMotion();
  useEffect(() => {
    const id = new URLSearchParams(location.search).get("experiment");
    if (list.some((f) => f.id === id)) setActive(id as FeatureId);
  }, []);
  const selected = list.find((f) => f.id === active);
  function open(id: FeatureId) {
    setActive(id);
    setReset(0);
    history.replaceState(null, "", `/playground?experiment=${id}`);
    setTimeout(
      () =>
        document
          .getElementById("experiment-workspace")
          ?.scrollIntoView({
            behavior: reduced ? "instant" : "smooth",
            block: "start",
          }),
      50,
    );
  }
  const filtered = list.filter(
    (f) =>
      (category === "All experiments" || f.category === category) &&
      `${f.name} ${f.description}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">EXPERIMENTAL SYSTEMS / 02</p>
          <h1>Follow your curiosity.</h1>
          <p>
            Thirteen workspaces. Real interactions. A closer look at what AI
            can—and can’t—do.
          </p>
        </div>
        <span className="badge neutral">Local experiments + optional AI</span>
      </div>
      <div className="playground-toolbar">
        <div className="search-field">
          <Search size={17} />
          <input
            aria-label="Search experiments"
            placeholder="Find an experiment…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button aria-label="Clear search" onClick={() => setQuery("")}>
              <X size={16} />
            </button>
          )}
        </div>
        <div
          className="category-tabs"
          role="group"
          aria-label="Filter category"
        >
          {[
            "All experiments",
            "Perception",
            "Language",
            "Simulation",
            "Spatial",
            "Creative",
          ].map((c) => (
            <button
              key={c}
              className={c === category ? "active" : ""}
              aria-pressed={c === category}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>
      {selected && (
        <section
          id="experiment-workspace"
          className={`workspace panel ${expanded ? "expanded" : ""}`}
        >
          <div className="workspace-header">
            <div>
              <p className="eyebrow">
                EXPERIMENT {String(selected.n).padStart(2, "0")} /{" "}
                {selected.category}
              </p>
              <h2>{selected.name}</h2>
            </div>
            <div className="row">
              <span className="badge neutral">{selected.mode}</span>
              <Button
                size="icon"
                variant="ghost"
                aria-label="Reset experiment"
                onClick={() => setReset((n) => n + 1)}
              >
                <RotateCcw size={17} />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                aria-label={
                  expanded ? "Collapse workspace" : "Expand workspace"
                }
                onClick={() => setExpanded(!expanded)}
              >
                <Maximize2 size={17} />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                aria-label="Close experiment"
                onClick={() => {
                  setActive(null);
                  setExpanded(false);
                  history.replaceState(null, "", "/playground");
                }}
              >
                <X size={18} />
              </Button>
            </div>
          </div>
          <div key={`${active}-${reset}`}>
            {["vision", "expression", "gestures"].includes(active!) ? (
              <Camera kind={active as "vision" | "expression" | "gestures"} />
            ) : ["translation", "scanner", "image"].includes(active!) ? (
              <Language kind={active as "translation" | "scanner" | "image"} />
            ) : active === "report" ? (
              <Report />
            ) : (
              <Simulations kind={active!} />
            )}
          </div>
        </section>
      )}
      <div className="experiment-count">
        <span>{filtered.length} experiments</span>
        <span>Choose a workspace to begin</span>
      </div>
      <div className="experiment-grid">
        {filtered.map((f) => {
          const Icon = icons[list.indexOf(f)];
          return (
            <motion.button
              key={f.id}
              data-feature={f.id}
              initial={reduced ? false : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className={`experiment-card ${active === f.id ? "active" : ""}`}
              onClick={() => open(f.id)}
            >
              <div className="experiment-card-top">
                <span className="experiment-icon">
                  <Icon size={23} strokeWidth={1.4} />
                </span>
                <span className="mono">{String(f.n).padStart(2, "0")}</span>
              </div>
              <div
                className={`card-visual ${f.category.toLowerCase()}`}
                aria-hidden="true"
              >
                <div />
                <div />
                <div />
                <div />
                <div />
              </div>
              <div className="row">
                <h2>{f.name}</h2>
              </div>
              <p>{f.description}</p>
              <div className="experiment-card-bottom">
                <span>{f.category}</span>
                <span>{f.mode}</span>
              </div>
            </motion.button>
          );
        })}
      </div>
      {!filtered.length && (
        <div className="empty">
          <h2>No experiments found</h2>
          <p>Try a different search or category.</p>
          <Button
            variant="outline"
            onClick={() => {
              setQuery("");
              setCategory("All experiments");
            }}
          >
            Clear filters
          </Button>
        </div>
      )}
    </>
  );
}
