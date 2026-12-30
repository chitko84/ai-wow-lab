export async function callAI(body: Record<string, unknown>) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 95000);
  try {
    const res = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Request failed. Try again.");
    return data;
  } catch (e) {
    if (e instanceof Error && e.name === "AbortError")
      throw new Error("The provider took too long. Please retry.");
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
