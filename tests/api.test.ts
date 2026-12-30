import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { GET, POST } from "../app/api/ai/route";
function request(body: unknown, origin = "http://127.0.0.1:3000") {
  return new Request("http://localhost:3000/api/ai", {
    method: "POST",
    headers: {
      host: "127.0.0.1:3000",
      origin,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}
beforeEach(() => {
  vi.stubEnv("OPENAI_API_KEY", "");
  vi.stubEnv("IMAGE_API_KEY", "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
describe("provider boundary", () => {
  it("accepts matching browser host and returns a clear missing-key error", async () => {
    const r = await POST(request({ task: "chat", messages: [] }));
    expect(r.status).toBe(503);
    expect((await r.json()).error).toContain("not configured");
  });
  it("rejects cross-origin and malformed origins", async () => {
    expect(
      (await POST(request({ task: "chat" }, "https://other.example"))).status,
    ).toBe(403);
    expect((await POST(request({ task: "chat" }, "null"))).status).toBe(403);
  });
  it("rejects non-object requests and unsupported tasks", async () => {
    expect((await POST(request(null))).status).toBe(400);
    expect((await POST(request({ task: "delete" }))).status).toBe(400);
  });
  it("returns capabilities without exposing credentials", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-secret");
    const r = await GET();
    expect(await r.json()).toEqual({ chat: true, image: true });
  });
  it("relays a validated conversation and returns provider text", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-secret");
    const mock = vi
      .fn()
      .mockResolvedValue(
        new Response(
          JSON.stringify({
            choices: [{ message: { content: "A test reply" } }],
          }),
          { status: 200 },
        ),
      );
    vi.stubGlobal("fetch", mock);
    const r = await POST(
      request({ task: "chat", messages: [{ role: "user", content: "Hello" }] }),
    );
    expect(await r.json()).toEqual({ text: "A test reply" });
    const sent = JSON.parse(mock.mock.calls[0][1].body);
    expect(sent.messages[0].role).toBe("system");
    expect(sent.messages[1].content).toBe("Hello");
  });
  it("does not leak upstream error bodies", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-secret");
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response("sensitive provider response", { status: 401 }),
        ),
    );
    const r = await POST(request({ task: "chat", messages: [] }));
    expect(r.status).toBe(502);
    expect(await r.text()).not.toContain("sensitive");
  });
});
