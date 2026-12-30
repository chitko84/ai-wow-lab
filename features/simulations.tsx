"use client";
import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  ReferenceLine,
} from "recharts";
import { Play, Pause, Save, RotateCcw } from "lucide-react";
import { Scene } from "@/components/scene-loader";
import { Button } from "@/components/ui/button";
import { useLab } from "@/components/provider";
import { demoSeries, energyModel, forecast, roomStep } from "@/lib/models";
export function Slider({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  unit = "",
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
}) {
  return (
    <label className="field">
      <span className="slider-label">
        <span>{label}</span>
        <strong>
          {value}
          {unit}
        </strong>
      </span>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(+e.target.value)}
      />
    </label>
  );
}
const tooltip = {
  contentStyle: {
    background: "#1b261e",
    border: "1px solid #4b6147",
    color: "#eef4e9",
  },
  labelStyle: { color: "#b8c6b3" },
};
export function Simulations({ kind }: { kind: string }) {
  if (kind === "prediction") return <Prediction />;
  if (kind === "twin") return <Twin />;
  if (kind === "world" || kind === "map") return <Spatial kind={kind} />;
  return <Energy explain={kind === "explain"} />;
}
function Prediction() {
  const [input, setInput] = useState(demoSeries.join(", ")),
    [dataset, setDataset] = useState("sample"),
    [horizon, setHorizon] = useState(4),
    [saved, setSaved] = useState(false);
  const lab = useLab();
  const values = input
    .split(/[\s,;]+/)
    .filter(Boolean)
    .map(Number);
  let error = "",
    result: ReturnType<typeof forecast> | null = null,
    mae: number | null = null;
  try {
    if (values.length > 200) throw Error("Use at most 200 values.");
    result = forecast(values, horizon);
    if (values.length >= 6) {
      const holdout = 2,
        f = forecast(values.slice(0, -holdout), holdout);
      mae =
        f.predictions.reduce(
          (s, n, i) => s + Math.abs(n - values[values.length - holdout + i]),
          0,
        ) / holdout;
    }
  } catch (e) {
    error = (e as Error).message;
  }
  const data = result
    ? [
        ...values.map((v, i) => ({
          period: i + 1,
          observed: v,
          trend: +result!.fitted[i].toFixed(2),
          forecast: i === values.length - 1 ? v : undefined,
        })),
        ...result.predictions.map((v, i) => ({
          period: values.length + i + 1,
          forecast: +v.toFixed(2),
        })),
      ]
    : [];
  function save() {
    if (!result) return;
    lab.record({
      feature: "prediction",
      inputs: { values, horizon, dataset },
      outputs: { ...result, holdoutMAE: mae, chart: data },
      note: "Ordinary least squares over equally spaced points; no seasonality or prediction intervals. Last two points form the holdout evaluation when n≥6.",
    });
    setSaved(true);
  }
  return (
    <div className="stack">
      <div className="work-grid">
        <div className="stack">
          <p className="notice">
            Ordinary least-squares trend. Sample values are synthetic weekly
            demand in units. Custom values must be equally spaced; this model
            does not handle seasonality or regime changes.
          </p>
          <label className="field">
            Dataset
            <select
              value={dataset}
              onChange={(e) => {
                setDataset(e.target.value);
                setInput(
                  e.target.value === "sample" ? demoSeries.join(", ") : "",
                );
                setSaved(false);
              }}
            >
              <option value="sample">Synthetic weekly demand</option>
              <option value="custom">My own equally spaced values</option>
            </select>
          </label>
          <label className="field">
            Observed values
            <textarea
              aria-label="Forecast values"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setSaved(false);
                setDataset("custom");
              }}
            />
          </label>
          <Slider
            label="Forecast horizon"
            value={horizon}
            onChange={(v) => {
              setHorizon(v);
              setSaved(false);
            }}
            min={1}
            max={12}
            unit=" periods"
          />
          <Button disabled={!!error} onClick={save}>
            <Save size={16} />
            {saved ? "Run saved" : "Save forecast run"}
          </Button>
          {error && (
            <p role="alert" className="notice error">
              {error}
            </p>
          )}
        </div>
        <div className="result-surface">
          <div className="metric-row">
            <div>
              <span>TREND / PERIOD</span>
              <strong>{result ? result.slope.toFixed(2) : "—"}</strong>
            </div>
            <div>
              <span>HOLDOUT MAE</span>
              <strong>{mae === null ? "n ≥ 6" : mae.toFixed(2)}</strong>
            </div>
          </div>
          <div
            className="chart"
            aria-label="Observed and forecast values chart"
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={data}
                margin={{ left: 0, right: 14, top: 15, bottom: 15 }}
              >
                <CartesianGrid stroke="#2e3c31" strokeDasharray="3 5" />
                <XAxis
                  dataKey="period"
                  stroke="#a4b29e"
                  fontSize={12}
                  label={{
                    value: "Period",
                    position: "insideBottom",
                    offset: -10,
                    fill: "#a4b29e",
                  }}
                />
                <YAxis stroke="#a4b29e" fontSize={12} width={40} />
                <Tooltip {...tooltip} />
                <Legend />
                <Line
                  name="Observed (units)"
                  dataKey="observed"
                  stroke="#c2f3ab"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  isAnimationActive={false}
                />
                <Line
                  name="Fitted trend"
                  dataKey="trend"
                  stroke="#758877"
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  name="Forecast (units)"
                  dataKey="forecast"
                  stroke="#edc489"
                  strokeDasharray="5 4"
                  strokeWidth={2}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="small-text">
            Holdout MAE fits all but the last two observations, then predicts
            those two. The displayed forecast refits all observations.
          </p>
        </div>
      </div>
      {result && (
        <div className="data-table">
          <table>
            <caption>Future values · units</caption>
            <thead>
              <tr>
                <th>Period</th>
                {result.predictions.map((_, i) => (
                  <th key={i}>{values.length + i + 1}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th>Prediction</th>
                {result.predictions.map((v, i) => (
                  <td key={i}>{v.toFixed(2)}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
function Energy({ explain }: { explain: boolean }) {
  const [people, setPeople] = useState(12),
    [outside, setOutside] = useState(31),
    [cooling, setCooling] = useState(5),
    [saved, setSaved] = useState(false);
  const lab = useLab(),
    m = energyModel(people, outside, cooling),
    baseline = energyModel(12, 31, 5);
  function save() {
    lab.record({
      feature: explain ? "explain" : "whatif",
      inputs: { occupants: people, outsideC: outside, coolingLevel: cooling },
      outputs: {
        ...m,
        baseline: baseline.total,
        delta: m.total - baseline.total,
      },
      note: "Illustrative additive model: kW = 2 + 0.12×people + 0.24×max(0,outside−22) + 0.35×cooling. Coefficients are invented for teaching; no real building prediction or calibrated confidence.",
    });
    setSaved(true);
  }
  return (
    <div className="work-grid">
      <div className="stack">
        <p className="notice">
          {explain
            ? "Each contribution below is an exact term in this model, not an explanation borrowed from a different model."
            : "Change the inputs to compare power demand against the fixed baseline."}{" "}
          This is an illustrative formula, not a validated building model.
        </p>
        <Slider
          label="Occupants"
          value={people}
          onChange={(v) => {
            setPeople(v);
            setSaved(false);
          }}
          min={0}
          max={50}
        />
        <Slider
          label="Outdoor temperature"
          value={outside}
          onChange={(v) => {
            setOutside(v);
            setSaved(false);
          }}
          min={10}
          max={42}
          unit=" °C"
        />
        <Slider
          label="Cooling level"
          value={cooling}
          onChange={(v) => {
            setCooling(v);
            setSaved(false);
          }}
          min={0}
          max={10}
        />
        <div className="formula">
          kW = 2 + 0.12 × occupants
          <br />+ 0.24 × max(0, outdoor °C − 22)
          <br />+ 0.35 × cooling level
        </div>
        <Button onClick={save}>
          <Save size={16} />
          {saved ? "Run saved" : "Save model run"}
        </Button>
      </div>
      <div className="result-surface">
        <div className="metric-row">
          <div>
            <span>ESTIMATED POWER</span>
            <strong>
              {m.total.toFixed(2)}
              <small> kW</small>
            </strong>
          </div>
          <div>
            <span>VS BASELINE</span>
            <strong>
              {m.total >= baseline.total ? "+" : ""}
              {(m.total - baseline.total).toFixed(2)}
              <small> kW</small>
            </strong>
          </div>
        </div>
        <div className="chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={m.contributions}
              layout="vertical"
              margin={{ left: 5, right: 20 }}
            >
              <CartesianGrid
                stroke="#2e3c31"
                strokeDasharray="3 5"
                horizontal={false}
              />
              <XAxis type="number" stroke="#a4b29e" fontSize={12} unit=" kW" />
              <YAxis
                type="category"
                dataKey="name"
                width={100}
                stroke="#a4b29e"
                fontSize={12}
              />
              <Tooltip {...tooltip} />
              <Bar
                name="Contribution (kW)"
                dataKey="value"
                fill="#b5dea0"
                radius={[0, 4, 4, 0]}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="small-text">
          {m.contributions.reduce((a, b) => (a.value > b.value ? a : b)).name}{" "}
          contributes the most. The terms sum to {m.total.toFixed(2)} kW.
          Confidence is not defined for this deterministic teaching formula.
        </p>
        <div className="contribution-list">
          {m.contributions.map((c) => (
            <span key={c.name}>
              {c.name}
              <strong>{c.value.toFixed(2)} kW</strong>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
function Twin() {
  const [people, setPeople] = useState(8),
    [vent, setVent] = useState(40),
    [outside, setOutside] = useState(32),
    [running, setRunning] = useState(false),
    [data, setData] = useState([
      {
        seconds: 0,
        temperature: 24,
        co2: 600,
        people: 8,
        ventilation: 40,
        outsideC: 32,
      },
    ]),
    [saved, setSaved] = useState(false);
  const lab = useLab();
  useEffect(() => {
    if (!running) return;
    const t = setInterval(
      () =>
        setData((p) => {
          const last = p[p.length - 1];
          let { temperature, co2 } = last;
          for (let i = 0; i < 10; i++) {
            const n = roomStep(temperature, co2, people, vent, outside);
            temperature = n.temperature;
            co2 = n.co2;
          }
          return [
            ...p.slice(-179),
            {
              seconds: last.seconds + 10,
              temperature,
              co2,
              people,
              ventilation: vent,
              outsideC: outside,
            },
          ];
        }),
      250,
    );
    return () => clearInterval(t);
  }, [running, people, vent, outside]);
  const current = data[data.length - 1];
  function save() {
    lab.record({
      feature: "twin",
      inputs: {
        people,
        ventilation: vent,
        outsideC: outside,
        initial: { temperature: 24, co2: 600 },
        speed: "40 simulated seconds per wall second",
      },
      outputs: {
        current,
        parameterHistory: data.map(
          ({ seconds, people, ventilation, outsideC }) => ({
            seconds,
            people,
            ventilation,
            outsideC,
          }),
        ),
        chart: data.map(({ seconds, temperature, co2 }) => ({
          seconds,
          temperature,
          co2,
        })),
      },
      note: "Explicit Euler, 1-second steps. dT/dt=(outside−T)/600 + people×0.0008 − ventilation×0.0006. dCO₂/dt=people×0.005/150×1000 − (CO₂−420)×(0.2+ventilation×0.08)/3600. Illustrative 150m³ room. Latest control settings and the last 180 recorded parameter snapshots are included; changing controls during a run makes it nonstationary.",
    });
    setSaved(true);
  }
  return (
    <div className="stack">
      <div className="work-grid">
        <div className="stack">
          <p className="notice">
            A simplified 150 m³ room, simulated at 40× speed. Temperature and
            CO₂ respond to people, outdoor temperature and ventilation. Not a
            health or engineering assessment.
          </p>
          <Slider
            label="People in room"
            value={people}
            onChange={(v) => {
              setPeople(v);
              setSaved(false);
            }}
            max={40}
          />
          <Slider
            label="Ventilation setting"
            value={vent}
            onChange={(v) => {
              setVent(v);
              setSaved(false);
            }}
            unit="%"
          />
          <Slider
            label="Outdoor temperature"
            value={outside}
            onChange={(v) => {
              setOutside(v);
              setSaved(false);
            }}
            min={10}
            max={42}
            unit=" °C"
          />
          <div className="row">
            <Button
              onClick={() => {
                setRunning(!running);
                setSaved(false);
              }}
            >
              {running ? <Pause size={15} /> : <Play size={15} />}{" "}
              {running ? "Pause" : "Run simulation"}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setRunning(false);
                setData([
                  {
                    seconds: 0,
                    temperature: 24,
                    co2: 600,
                    people: 8,
                    ventilation: 40,
                    outsideC: 32,
                  },
                ]);
                setSaved(false);
              }}
            >
              <RotateCcw size={15} />
              Restart
            </Button>
            <Button variant="outline" onClick={save}>
              <Save size={15} />
              {saved ? "Saved" : "Save run"}
            </Button>
          </div>
          <details>
            <summary>Inspect the equations</summary>
            <p className="formula">
              dT/dt = (outside − T)/600 + 0.0008 × people − 0.0006 × ventilation
              <br />
              dCO₂/dt = people × 0.005/150 × 1000 − (CO₂ − 420) × ACH/3600
              <br />
              ACH = 0.2 + 0.08 × ventilation
              <br />
              Euler step: 1 second. Initial: 24 °C, 600 ppm.
            </p>
          </details>
        </div>
        <div className="result-surface">
          <Scene kind="twin" temperature={current.temperature} compact />
          <div className="metric-row">
            <div>
              <span>TEMPERATURE</span>
              <strong>
                {current.temperature.toFixed(1)}
                <small> °C</small>
              </strong>
            </div>
            <div>
              <span>CO₂</span>
              <strong>
                {current.co2.toFixed(0)}
                <small> ppm</small>
              </strong>
            </div>
          </div>
          <p className="small-text">
            Simulated time: {current.seconds} seconds ·{" "}
            {running ? "running" : "paused"} · last 180 readings
          </p>
        </div>
      </div>
      <div className="chart wide">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ right: 20, bottom: 15, left: 5 }}>
            <CartesianGrid stroke="#2e3c31" />
            <XAxis
              dataKey="seconds"
              stroke="#a4b29e"
              fontSize={12}
              label={{
                value: "Simulated time (seconds)",
                position: "insideBottom",
                offset: -10,
                fill: "#a4b29e",
              }}
            />
            <YAxis
              yAxisId="t"
              stroke="#b5dea0"
              domain={["auto", "auto"]}
              fontSize={12}
              tickFormatter={(n) => n.toFixed(1)}
            />
            <YAxis
              yAxisId="c"
              orientation="right"
              stroke="#edc489"
              domain={["auto", "auto"]}
              fontSize={12}
              tickFormatter={(n) => n.toFixed(0)}
            />
            <Tooltip {...tooltip} />
            <Legend />
            <Line
              yAxisId="t"
              dataKey="temperature"
              name="Temperature (°C, left)"
              stroke="#b5dea0"
              dot={false}
              isAnimationActive={false}
            />
            <Line
              yAxisId="c"
              dataKey="co2"
              name="CO₂ (ppm, right)"
              stroke="#edc489"
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
const cities = [
  { name: "Kuala Lumpur", lat: 3.14, lon: 101.69, detail: "Malaysia · UTC+8" },
  { name: "Tokyo", lat: 35.68, lon: 139.69, detail: "Japan · UTC+9" },
  { name: "London", lat: 51.51, lon: -0.13, detail: "United Kingdom" },
  { name: "San Francisco", lat: 37.77, lon: -122.42, detail: "United States" },
  { name: "Sydney", lat: -33.87, lon: 151.21, detail: "Australia" },
];
function Spatial({ kind }: { kind: "world" | "map" }) {
  const [selected, setSelected] = useState(0),
    [rotation, setRotation] = useState(0),
    [saved, setSaved] = useState(false);
  const lab = useLab(),
    isMap = kind === "map";
  const stations = [
    {
      name: "Sensor station",
      detail:
        "Collects measurements in this virtual scene. Click a station or choose it below.",
    },
    {
      name: "Compute station",
      detail:
        "Represents the inference node of the miniature lab. This is an exploratory 3D environment.",
    },
    {
      name: "Power station",
      detail:
        "Represents the energy source for the virtual lab. No external system is connected.",
    },
  ];
  const item = isMap ? cities[selected] : stations[selected];
  return (
    <div className="work-grid spatial-work">
      <div className="result-surface">
        <Scene
          kind={kind}
          selected={selected}
          onSelect={(i) => {
            setSelected(i);
            setSaved(false);
          }}
          rotation={rotation}
        />
        <p className="small-text muted">
          Drag to orbit · scroll to zoom
          {isMap
            ? " · geographic coordinate grid, without country boundaries"
            : " · right-drag to pan"}
        </p>
      </div>
      <div className="stack">
        <p className="notice">
          {isMap
            ? "Selectable geographic coordinates on a procedural globe. Locations are static examples, not live telemetry."
            : "An interactive miniature lab. Explore three stations using orbit, zoom, pan, or the keyboard-accessible controls."}
        </p>
        <label className="field">
          {isMap ? "Location" : "Station"}
          <select
            value={selected}
            onChange={(e) => {
              setSelected(+e.target.value);
              setSaved(false);
            }}
          >
            {(isMap ? cities : stations).map((s, i) => (
              <option key={s.name} value={i}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <div className="location-detail">
          <span className="tiny-label">
            SELECTED {isMap ? "LOCATION" : "HOTSPOT"}
          </span>
          <h3>{item.name}</h3>
          <p>{item.detail}</p>
          {isMap && (
            <p className="mono">
              {cities[selected].lat}° latitude
              <br />
              {cities[selected].lon}° longitude
            </p>
          )}
        </div>
        {!isMap && (
          <Slider
            label="World rotation"
            value={rotation}
            onChange={setRotation}
            min={-3.14}
            max={3.14}
            step={0.01}
            unit=" rad"
          />
        )}
        <Button
          onClick={() => {
            lab.record({
              feature: kind,
              inputs: { selection: selected },
              outputs: isMap
                ? { ...cities[selected] }
                : { ...stations[selected], rotation },
              note: isMap
                ? "Static geographic markers on a procedural coordinate globe; no live signals."
                : "Procedural interactive environment.",
            });
            setSaved(true);
          }}
        >
          <Save size={16} />
          {saved ? "Selection saved" : "Save selection"}
        </Button>
      </div>
    </div>
  );
}
