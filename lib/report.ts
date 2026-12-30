import type { Run } from "@/components/provider";
export const escapeHTML = (s: unknown) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
function chart(run: Run) {
  const series = run.outputs.chart;
  if (!Array.isArray(series) || !series.length) return "";
  const keys = Object.keys(series[0]).filter(
    (k) =>
      !["period", "seconds"].includes(k) &&
      series.some((p) => typeof p[k] === "number"),
  );
  const colors = ["#285e3d", "#a5632e", "#637664"];
  return keys
    .map((key, i) => {
      const nums = series
        .map((p) => p[key])
        .filter((n) => typeof n === "number" && Number.isFinite(n));
      if (!nums.length) return "";
      const min = Math.min(...nums),
        max = Math.max(...nums),
        range = max - min || 1;
      const points = series
        .map((p, j) =>
          typeof p[key] === "number"
            ? `${55 + (j / Math.max(1, series.length - 1)) * 560},${180 - ((p[key] - min) / range) * 130}`
            : null,
        )
        .filter(Boolean)
        .join(" ");
      return `<figure><figcaption>${escapeHTML(key)} · ${key === "temperature" ? "°C" : key === "co2" ? "ppm" : "units"}</figcaption><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 220" role="img" aria-label="${escapeHTML(key)} chart"><path d="M55 30 V180 H615" fill="none" stroke="#abb5ad"/><text x="0" y="52" font-size="12">${max.toFixed(1)}</text><text x="0" y="180" font-size="12">${min.toFixed(1)}</text><polyline points="${points}" fill="none" stroke="${colors[i % 3]}" stroke-width="2"/><text x="55" y="205" font-size="12">${escapeHTML(series[0].period ?? series[0].seconds)}</text><text x="540" y="205" font-size="12">${escapeHTML(series.at(-1).period ?? series.at(-1).seconds)} ${"seconds" in series[0] ? "seconds" : "period"}</text></svg></figure>`;
    })
    .join("");
}
function conclusion(r: Run) {
  if (r.feature === "prediction" && typeof r.outputs.slope === "number")
    return `The fitted trend changes by ${r.outputs.slope.toFixed(2)} units per period. This extrapolation assumes the trend continues.`;
  if (["whatif", "explain"].includes(r.feature))
    return `The explicit model gives ${Number(r.outputs.total).toFixed(2)} kW. This result applies only to the stated teaching coefficients.`;
  if (r.feature === "twin")
    return "The displayed time series is the recorded simulated trajectory, not measured sensor data.";
  return "The output below is the saved result from this interaction. Interpret it together with its method and limitations.";
}
export function reportHTML(runs: Run[]) {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>AI WOW LAB — Experiment report</title><style>body{font:16px/1.6 system-ui,sans-serif;max-width:920px;margin:50px auto;padding:0 24px;color:#22322a}h1{font-size:42px;letter-spacing:-2px}h2{margin-top:40px}article{border-top:1px solid #ccd7ce;margin-top:35px;padding-top:20px;break-inside:avoid}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f1f5ef;padding:18px;border-radius:8px;font-size:13px}small{color:#5e7264}figure{margin:20px 0}svg{max-width:100%;width:640px}.note{border-left:3px solid #83a772;padding:10px 18px;background:#f2f6f0}@media print{body{margin:0}article{break-inside:auto}}</style><h1>AI WOW LAB</h1><p>Experiment notebook · ${escapeHTML(new Date().toISOString())}</p><p>${runs.length} recorded runs. Contains actual saved inputs and outputs; simulation and provider dependencies are stated for each run. Camera frames and live expression/gesture data are never retained.</p>${runs.map((r) => `<article><small>${escapeHTML(r.at)}</small><h2>${escapeHTML(r.feature)}</h2><h3>Inputs</h3><pre>${escapeHTML(JSON.stringify(r.inputs, null, 2))}</pre><h3>Outputs</h3><pre>${escapeHTML(JSON.stringify(r.outputs, null, 2))}</pre>${chart(r)}<h3>Conclusion</h3><p>${escapeHTML(conclusion(r))}</p><p class="note">${escapeHTML(r.note)}</p></article>`).join("")}<p>Generated locally. Use your browser’s Print → Save as PDF for a PDF copy.</p></html>`;
}
export function download(content: string, type: string, name: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
