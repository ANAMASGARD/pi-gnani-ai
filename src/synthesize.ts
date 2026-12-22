import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { basename, dirname, extname, join } from "node:path";
import type { ToolDefinition } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import { speechRequest, workspacePath } from "./speech.ts";

const parameters = Type.Object({
  text: Type.String({ minLength: 1, maxLength: 2048 }),
  path: Type.String({ description: "New .wav or .mp3 file in the working directory." }),
  model: Type.Optional(Type.Enum(["timbre-v3.0", "timbre-v2.5"], { type: "string" })),
  voice: Type.Optional(Type.String({
    description: "Voice for the selected model. Defaults to Shivani for v3.0 or Kaveri for v2.5."
  })),
  language: Type.Optional(Type.Enum([
    "auto", "bn-IN", "en-IN", "gu-IN", "hi-IN", "hi-en", "kn-IN", "ml-IN", "mr-IN", "pa-IN", "ta-IN", "te-IN"
  ], { type: "string" }))
});

export const synthesizeTool = {
  name: "gnani_speak",
  label: "Gnani Timbre",
  description: "Send text to Gnani to generate a WAV or MP3 file. Defaults to Timbre v3.0 with automatic language detection.",
  parameters,
  async execute(_id, params, signal, _update, ctx) {
    const { text, path, model = "timbre-v3.0", language = "auto" } = params;
    const voice = params.voice ?? (model === "timbre-v3.0" ? "Shivani" : "Kaveri");
    if (!text.trim()) throw new Error("Enter text to synthesize.");
    const container = extname(path).slice(1).toLowerCase();
    if (container !== "wav" && container !== "mp3") {
      throw new Error("Choose a .wav or .mp3 output path.");
    }

    const folder = await workspacePath(ctx.cwd, dirname(path));
    const output = join(folder, basename(path));
    if (existsSync(output)) throw new Error("Output already exists. Choose a new file name.");

    const body = JSON.stringify({
      text, voice, model, language,
      audio_config: { container, sample_rate: 24000 }
    });
    const response = await speechRequest(ctx, "/api/v1/tts/inference", body, signal);
    const audio = Buffer.from(await response.arrayBuffer());
    const expected = container === "wav" ? "audio/wav" : "audio/mpeg";
    if (!response.headers.get("content-type")?.startsWith(expected) || !audio.length) {
      throw new Error(`Gnani returned no usable ${container} audio.`);
    }

    await writeFile(output, audio, { flag: "wx", signal });
    return {
      content: [{ type: "text", text: `Saved speech to ${path}` }],
      details: { path, model, voice, bytes: audio.length }
    };
  }
} satisfies ToolDefinition<typeof parameters>;
