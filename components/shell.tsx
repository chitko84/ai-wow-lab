"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  FlaskConical,
  Command,
  Orbit,
  PanelLeftClose,
  PanelLeftOpen,
  SlidersHorizontal,
  Mic,
  MicOff,
} from "lucide-react";
import { useState } from "react";
import { useLab } from "./provider";
import { useSpeech } from "@/lib/speech";
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname(),
    router = useRouter(),
    speech = useSpeech(),
    [navMessage, setNavMessage] = useState(""),
    [open, setOpen] = useState(false),
    { quality, setQuality, runs, storageError } = useLab();
  return (
    <div className="app-shell">
      <aside className={open ? "sidebar open" : "sidebar"}>
        <Link href="/" className="brand" onClick={() => setOpen(false)}>
          <span className="brand-icon">
            <FlaskConical size={23} />
          </span>
          <span>
            AI WOW LAB<small>EXPERIMENTAL SYSTEMS</small>
          </span>
        </Link>
        <div className="nav-caption">WORKSPACE</div>
        <nav>
          <Link
            className={path === "/" ? "active" : ""}
            href="/"
            onClick={() => setOpen(false)}
          >
            <Command size={18} />
            Command center<span>01</span>
          </Link>
          <Link
            className={path === "/playground" ? "active" : ""}
            href="/playground"
            onClick={() => setOpen(false)}
          >
            <Orbit size={18} />
            Playground<span>02</span>
          </Link>
        </nav>
        <div className="sidebar-note">
          <div className="tiny-label">YOUR LAB, YOUR PACE</div>
          <p>
            Small experiments.
            <br />
            Unexpected possibilities.
          </p>
          <div className="line" />
          <span>{runs.length} recorded experiments</span>
        </div>
        <div className="sidebar-bottom">
          <button
            className="button outline small nav-voice"
            onClick={() =>
              speech.listening
                ? speech.stop()
                : speech.start((t) => {
                    const command = t
                      .toLowerCase()
                      .replace(/[.!?]/g, "")
                      .trim();
                    if (command === "open playground") {
                      router.push("/playground");
                      setNavMessage("Opening playground.");
                    } else if (command === "return home") {
                      router.push("/");
                      setNavMessage("Returning home.");
                    } else if (command === "show analytics") {
                      router.push("/#analytics");
                      setNavMessage("Showing analytics.");
                    } else
                      setNavMessage(
                        "Try Open Playground, Show Analytics, or Return Home.",
                      );
                    setOpen(false);
                  })
            }
          >
            {speech.listening ? <MicOff size={14} /> : <Mic size={14} />}Voice
            navigation
          </button>
          <p className="small-text">
            Browser recognition may process audio remotely.
          </p>
          {(navMessage || speech.error) && (
            <p role="status">{speech.error || navMessage}</p>
          )}
          <label className="quality">
            <SlidersHorizontal size={16} />
            High-quality 3D
            <input
              type="checkbox"
              checked={quality}
              onChange={(e) => setQuality(e.target.checked)}
            />
          </label>
          <p>Local-first · v1.0</p>
        </div>
      </aside>
      {open && (
        <button
          className="nav-scrim"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        />
      )}
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="mobile-toggle"
              aria-label="Toggle navigation"
              onClick={() => setOpen(!open)}
            >
              {open ? <PanelLeftClose /> : <PanelLeftOpen />}
            </button>
            <span>Workspace</span>
            <span>/</span>
            <strong>
              {path === "/playground"
                ? "Experimental playground"
                : "AI command center"}
            </strong>
          </div>
          <span className="top-note">
            25 experiments <span className="mono">/</span> infinite curiosity
          </span>
        </header>
        {storageError && (
          <p role="status" className="notice">
            {storageError}
          </p>
        )}
        <main>{children}</main>
        <footer>
          <span>AI WOW LAB</span>
          <span>Explore carefully. Understand what’s real.</span>
        </footer>
      </div>
    </div>
  );
}
