import { mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ExtensionToolContext } from "@earendil-works/pi-coding-agent";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { synthesizeTool } from "../src/synthesize.ts";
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

test.each([
  [401, "API key"],
  [403, "permissions"],
  [429, "quota"]
] as const)("HTTP %i returns a safe hint", async (status, hint) => {
  request.mockResolvedValue(new Response("private content", { status }));
  const result = transcribe();
  await expect(result).rejects.toThrow(hint);
  await expect(result).rejects.not.toThrow("private content");
});

test("Pi cancellation reaches the Gnani request", async () => {
  const controller = new AbortController();
  request.mockImplementation(async (_url, init) => {
    controller.abort();
    init?.signal?.throwIfAborted();
    return Response.json({ transcript: "unexpected" });
  });
  const result = transcribeTool.execute("id", { path: "sample.wav" }, controller.signal, undefined, context());
  await expect(result).rejects.toMatchObject({ name: "AbortError" });
});

test("malformed replies do not become transcripts", async () => {
  request.mockResolvedValueOnce(Response.json({ error: "private content" }));
  await expect(transcribe()).rejects.toThrow("invalid transcription");
});

function speak(options: Partial<Parameters<typeof synthesizeTool.execute>[1]> = {}) {
  return synthesizeTool.execute(
    "id", { text: "Friday", path: "result.wav", ...options }, undefined, undefined, context()
  );
}

test.each([
  ["timbre-v3.0", "Shivani", "wav", "audio/wav"],
  ["timbre-v2.5", "Kaveri", "mp3", "audio/mpeg"]
] as const)("synthesizes %s with a matching voice and container", async (model, voice, container, mime) => {
  const path = "result." + container;
  const audio = Buffer.from("audio bytes");
  request.mockResolvedValue(new Response(audio, { headers: { "content-type": mime } }));
  await speak({ path, model });
  const [url, init] = request.mock.calls[0];
  expect(url).toBe("https://api.vachana.ai/api/v1/tts/inference");
  expect(JSON.parse(String(init?.body))).toEqual({
    text: "Friday", voice, model, language: "auto",
    audio_config: { container, sample_rate: 24000 }
  });
  expect(await readFile(join(cwd, path))).toEqual(audio);
});

test("synthesis rejects invalid destinations before making a request", async () => {
  await expect(speak({ path: "../outside.wav" })).rejects.toThrow("working directory");
  await expect(speak({ path: "script.js" })).rejects.toThrow(".wav or .mp3");
  await expect(speak({ path: "sample.wav" })).rejects.toThrow("already exists");
  await expect(speak({ text: " " })).rejects.toThrow("Enter text");
  expect(request).not.toHaveBeenCalled();
});

test("synthesis never overwrites a file created during the request", async () => {
  const file = join(cwd, "result.wav");
  request.mockImplementation(async () => {
    await writeFile(file, "keep me");
    return new Response("audio", { headers: { "content-type": "audio/wav" } });
  });
  await expect(speak()).rejects.toThrow("EEXIST");
  expect(await readFile(file, "utf8")).toBe("keep me");
});

test("a non-audio response leaves no file behind", async () => {
  request.mockResolvedValue(Response.json({ error: "invalid voice" }));
  await expect(speak()).rejects.toThrow("no usable wav audio");
  await expect(readFile(join(cwd, "result.wav"))).rejects.toThrow("ENOENT");
});
