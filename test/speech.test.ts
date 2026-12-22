import { mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ExtensionToolContext } from "@earendil-works/pi-coding-agent";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { transcribeTool } from "../src/transcribe.ts";

let cwd: string;
const request = vi.fn<typeof fetch>();
const getApiKeyForProvider = vi.fn();

beforeEach(async () => {
  cwd = await mkdtemp(join(tmpdir(), "pi-gnani-"));
  await writeFile(join(cwd, "sample.wav"), "test audio");
  getApiKeyForProvider.mockResolvedValue("test-key");
  vi.stubGlobal("fetch", request);
});

afterEach(async () => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
  await rm(cwd, { recursive: true, force: true });
});

function context() {
  return { cwd, modelRegistry: { getApiKeyForProvider } } as unknown as ExtensionToolContext;
}

function transcribe(options: Partial<Parameters<typeof transcribeTool.execute>[1]> = {}) {
  return transcribeTool.execute("id", { path: "sample.wav", ...options }, undefined, undefined, context());
}

test.each([undefined, "auto", "indic-auto"])("Prisma v3.0 detects language for %s", async language => {
  request.mockResolvedValue(Response.json({ transcript: "Friday", detected_language_code: "en-IN" }));
  const result = await transcribe({ language });
  expect(getApiKeyForProvider).toHaveBeenCalledWith("gnani");
  const [url, init] = request.mock.calls[0];
  expect(url).toBe("https://api.vachana.ai/stt/v3");
  expect(new Headers(init?.headers).get("X-API-Key-ID")).toBe("test-key");
  const body = init?.body as FormData;
  expect(body.get("model")).toBe("prisma-v3.0");
  expect(body.get("language_code")).toBe("indic-auto");
  expect(await (body.get("audio_file") as File).text()).toBe("test audio");
  expect(result.content[0].text).toBe("Friday");
  expect(result.details.language).toBe("en-IN");
});

test("Prisma v2.5 uses the default API model and handles silence", async () => {
  request.mockResolvedValue(Response.json({ transcript: "" }));
  const result = await transcribe({ model: "prisma-v2.5", language: "hi-IN", format: "verbatim" });
  const body = request.mock.calls[0][1]?.body as FormData;
  expect(body.has("model")).toBe(false);
  expect(body.get("language_code")).toBe("hi-IN");
  expect(body.get("format")).toBe("verbatim");
  expect(result.content[0].text).toBe("No speech detected.");
});

test("unsupported model options and paths never reach Gnani", async () => {
  await expect(transcribe({ model: "prisma-v2.5", language: "indic-auto" })).rejects.toThrow("language");
  await expect(transcribe({ model: "prisma-v2.5", format: "codemix" })).rejects.toThrow("prisma-v3.0");
  await symlink(tmpdir(), join(cwd, "outside"), "dir");
  await expect(transcribe({ path: "outside" })).rejects.toThrow("working directory");
  await writeFile(join(cwd, "empty.wav"), "");
  await expect(transcribe({ path: "empty.wav" })).rejects.toThrow("non-empty");
  expect(request).not.toHaveBeenCalled();
});

test("missing credentials give login instructions without sending audio", async () => {
  getApiKeyForProvider.mockResolvedValue(undefined);
  await expect(transcribe()).rejects.toThrow("/login gnani");
  expect(request).not.toHaveBeenCalled();
});

test("failed requests and malformed replies do not return private response data", async () => {
  request.mockResolvedValueOnce(new Response("private content", { status: 429 }));
  await expect(transcribe()).rejects.toThrow(/^Gnani .*429\). Check your quota or retry later\.$/);
  request.mockResolvedValueOnce(Response.json({ error: "private content" }));
  await expect(transcribe()).rejects.toThrow("invalid transcription");
});
