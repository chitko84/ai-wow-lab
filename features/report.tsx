"use client";
import { useState } from "react";
import { Download, FileText, Check } from "lucide-react";
import { useLab } from "@/components/provider";
import { Button } from "@/components/ui/button";
import { download, reportHTML } from "@/lib/report";
export function Report() {
  const { runs } = useLab(),
    [status, setStatus] = useState("");
  function generate(format: "html" | "json") {
    try {
      download(
        format === "html"
          ? reportHTML(runs)
          : JSON.stringify(
              {
                app: "AI WOW LAB",
                generatedAt: new Date().toISOString(),
                runs,
              },
              null,
              2,
            ),
        format === "html" ? "text/html" : "application/json",
        `ai-wow-lab-report.${format}`,
      );
      setStatus("Report downloaded.");
    } catch {
      setStatus("Download failed. Please try again.");
    }
  }
  return (
    <div className="stack">
      <div className="report-banner">
        <FileText size={42} />
        <div>
          <h2>Your experiments, in one place.</h2>
          <p>
            {runs.length} runs ready to export. Includes saved inputs, actual
            results, charts and limitations.
          </p>
        </div>
      </div>
      <p className="notice">
        Reports are generated locally. HTML includes readable charts and can be
        printed to PDF. Camera, expression and gesture frames/results are
        intentionally not retained. Uploaded images and generated images are not
        embedded. Translation text and document summaries may appear if you
        saved those runs.
      </p>
      <div className="row">
        <Button disabled={!runs.length} onClick={() => generate("html")}>
          <Download size={16} />
          Download complete report
        </Button>
        <Button
          variant="outline"
          disabled={!runs.length}
          onClick={() => generate("json")}
        >
          Export raw JSON
        </Button>
      </div>
      {status && (
        <p role="status" className="notice">
          {status}
        </p>
      )}
      {runs.length ? (
        <div className="run-list">
          {[...runs].reverse().map((r) => (
            <details key={r.id}>
              <summary>
                <span>{r.feature}</span>
                <span>{new Date(r.at).toLocaleString()}</span>
              </summary>
              <pre>
                {JSON.stringify(
                  { inputs: r.inputs, outputs: r.outputs, limitations: r.note },
                  null,
                  2,
                )}
              </pre>
            </details>
          ))}
        </div>
      ) : (
        <div className="empty">
          <h3>Your notebook is empty.</h3>
          <p>
            Open an experiment and use Save run, or run the agent, scanner,
            translation or image studio.
          </p>
        </div>
      )}
    </div>
  );
}
