import { openAsBlob } from "node:fs";
import { stat } from "node:fs/promises";
import { extname } from "node:path";
import type { ToolDefinition } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import { speechRequest, workspacePath } from "./speech.ts";

const parameters = Type.Object({
  path: Type.String({ description: "Audio file in the working directory, up to 30 seconds." }),
  model: Type.Optional(Type.Enum(["prisma-v3.0", "prisma-v2.5"], { type: "string" })),
  language: Type.Optional(Type.String({
    description: "Language code such as hi-IN. v3.0 accepts auto (default) or up to four comma-separated hints. v2.5 defaults to en-IN."
  })),
  format: Type.Optional(Type.Enum(["verbatim", "transcribe", "codemix", "transliterate"], { type: "string" }))
});

export const transcribeTool = {
  name: "gnani_transcribe",
  label: "Gnani Prisma",
  description: "Send a short WAV, MP3, OGG, FLAC, AAC or M4A clip to Gnani for transcription. Defaults to Prisma v3.0.",
  parameters,
  async execute(_id, { path, model = "prisma-v3.0", language, format }, signal, _update, ctx) {
    const v3 = model === "prisma-v3.0";
    const code = v3 && (!language || language === "auto") ? "indic-auto" : language ?? "en-IN";
    const hints = code.split(",");
    const validCodes = hints.length <= (v3 ? 4 : 1) &&
      hints.every(hint => /^(bn|en|gu|hi|kn|ml|mr|pa|ta|te)-IN$/.test(hint));
    if (!validCodes && !(v3 && code === "indic-auto")) {
      throw new Error(`Invalid language for ${model}. Use a code such as en-IN or hi-IN.`);
    }
    if (!v3 && (format === "codemix" || format === "transliterate")) {
      throw new Error(`${format} requires prisma-v3.0.`);
    }

    const file = await workspacePath(ctx.cwd, path);
    const ext = extname(file).toLowerCase();
    if (!/^\.(wav|mp3|ogg|flac|aac|m4a)$/.test(ext)) {
      throw new Error("Choose a WAV, MP3, OGG, FLAC, AAC or M4A file.");
    }
    const info = await stat(file);
    if (!info.isFile() || !info.size || info.size > 25 * 1024 * 1024) {
      throw new Error("Choose a non-empty audio file up to 25 MiB.");
    }

    const body = new FormData();
    body.set("audio_file", await openAsBlob(file), "audio" + ext);
    body.set("language_code", code);
    // Gnani selects v2.5 when the model field is omitted.
    if (v3) body.set("model", model);
    if (format) body.set("format", format);

    const response = await speechRequest(ctx, "/stt/v3", body, signal);
    const result: { success?: boolean; transcript?: unknown; detected_language_code?: string } =
      await response.json();
    if (result?.success === false || typeof result?.transcript !== "string") {
      throw new Error("Gnani returned an invalid transcription.");
    }
    return {
      content: [{ type: "text", text: result.transcript || "No speech detected." }],
      details: { model, language: result.detected_language_code ?? code }
    };
  }
} satisfies ToolDefinition<typeof parameters>;
