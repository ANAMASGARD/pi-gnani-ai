import { createModels, getSupportedThinkingLevels } from "@earendil-works/pi-ai";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { expect, test, vi } from "vitest";
import gnani, { createGnaniProvider } from "../src/index.ts";

test("Pi registers Evon and both speech tools", () => {
  const registerProvider = vi.fn();
  const registerTool = vi.fn();
  gnani({ registerProvider, registerTool } as unknown as ExtensionAPI);

  expect(registerProvider).toHaveBeenCalledOnce();
  const provider = registerProvider.mock.calls[0][0];
  expect(provider).toMatchObject({ id: "gnani", name: "Gnani AI" });
  expect(provider.getModels()).toMatchObject([{ id: "evon-v3.5", input: ["text"] }]);
  expect(registerTool.mock.calls.map(([tool]) => tool.name)).toEqual(["gnani_transcribe", "gnani_speak"]);
});

function registry() {
  const models = createModels({
    authContext: {
      env: async name => name === "GNANI_API_KEY" ? "environment-key" : undefined,
      fileExists: async () => false
    }
  });
  models.setProvider(createGnaniProvider());
  return models;
}

test("a saved key takes precedence until logout", async () => {
  const models = registry();
  const key = async () => (await models.getAuth("gnani"))?.auth.apiKey;
  expect(await key()).toBe("environment-key");
  await models.login("gnani", "api_key", { prompt: async () => "saved-key", notify: vi.fn() });
  expect(await key()).toBe("saved-key");
  await models.logout("gnani");
  expect(await key()).toBe("environment-key");
});

test.each([
  ["off", undefined],
  ["minimal", 1024],
  ["low", 2048],
  ["medium", 8192],
  ["high", 12288]
] as const)("Pi sends the Evon request for thinking %s", async (level, budget) => {
  const models = registry();
  const [model] = models.getModels("gnani");
  expect(getSupportedThinkingLevels(model)).toContain(level);
  const chunk = { choices: [{ delta: { content: "Hello" }, finish_reason: "stop" }] };
  const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(
    new Response(`data: ${JSON.stringify(chunk)}\n\ndata: [DONE]\n\n`, {
      headers: { "Content-Type": "text/event-stream" }
    })
  );
  const response = await models.completeSimple(model, {
    messages: [{ role: "user", content: "Hello", timestamp: Date.now() }]
  }, { fetch, reasoning: level === "off" ? undefined : level });
  expect(response.stopReason).toBe("stop");
  const [url, init] = fetch.mock.calls[0];
  expect(String(url)).toBe("https://api.vachana.ai/v1/chat/completions");
  expect(new Headers(init?.headers).get("authorization")).toBe("Bearer environment-key");
  const body = JSON.parse(String(init?.body));
  expect(body).toMatchObject({
    model: "evon-v3.5",
    stream: true,
    stream_options: { include_usage: true },
    max_tokens: 16384,
    reasoning_effort: level === "off" ? "none" : level
  });
  expect(body.reasoning_budget).toBe(budget);
  expect(body).not.toHaveProperty("store");
});
