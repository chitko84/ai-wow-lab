export function forecast(values: number[], horizon = 4) {
  if (values.length < 4 || values.some((v) => !Number.isFinite(v)))
    throw new Error("Enter at least four finite values.");
  const n = values.length,
    mean = values.reduce((a, b) => a + b, 0) / n,
    xm = (n - 1) / 2;
  const slope =
    values.reduce((s, y, i) => s + (i - xm) * (y - mean), 0) /
    values.reduce((s, _, i) => s + (i - xm) ** 2, 0);
  const intercept = mean - slope * xm;
  return {
    slope,
    intercept,
    predictions: Array.from(
      { length: horizon },
      (_, i) => intercept + slope * (n + i),
    ),
    fitted: values.map((_, i) => intercept + slope * i),
  };
}
export function energyModel(
  occupants: number,
  outside: number,
  cooling: number,
) {
  const contributions = [
    { name: "Base load", value: 2 },
    { name: "Occupants", value: occupants * 0.12 },
    { name: "Outdoor heat", value: Math.max(0, outside - 22) * 0.24 },
    { name: "Cooling setting", value: cooling * 0.35 },
  ];
  return {
    contributions,
    total: contributions.reduce((s, c) => s + c.value, 0),
  };
}
export function roomStep(
  temp: number,
  co2: number,
  people: number,
  ventilation: number,
  outside: number,
  seconds = 1,
) {
  // Explicit Euler: time constant is 600 s, volume 150 m³, 0.005 L CO₂/s/person.
  const ach = 0.2 + ventilation * 0.08;
  return {
    temperature:
      temp +
      ((outside - temp) / 600 + people * 0.0008 - ventilation * 0.0006) *
        seconds,
    co2:
      co2 +
      (((people * 0.005) / 150) * 1000 - ((co2 - 420) * ach) / 3600) * seconds,
  };
}
export function summarize(text: string) {
  const sentences = text.replace(/\s+/g, " ").match(/[^.!?]+[.!?]*/g) || [];
  const words = text.toLowerCase().match(/\b[a-z]{4,}\b/g) || [];
  const counts: Record<string, number> = {};
  words.forEach((w) => (counts[w] = (counts[w] || 0) + 1));
  return sentences
    .map((s, i) => ({
      s,
      i,
      score:
        (s.toLowerCase().match(/\b[a-z]{4,}\b/g) || []).reduce(
          (n, w) => n + (counts[w] || 0),
          0,
        ) / Math.sqrt(s.length || 1),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .sort((a, b) => a.i - b.i)
    .map((x) => x.s.trim())
    .join(" ");
}
export const demoSeries = [22, 25, 24, 29, 31, 30, 34, 36, 35, 39, 41, 43];
