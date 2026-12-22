import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ExtensionToolContext } from "@earendil-works/pi-coding-agent";
import { expect, test } from "vitest";
import { synthesizeTool } from "../src/synthesize.ts";
import { transcribeTool } from "../src/transcribe.ts";

const apiKey = process.env.GNANI_API_KEY;
if (!apiKey) throw new Error("Set GNANI_API_KEY to run the live tests.");

test.each(["2.5", "3.0"] as const)(
  "Timbre and Prisma v%s round trip",
  async version => {
    const cwd = await mkdtemp(join(tmpdir(), "gnani-speech-"));
    const ctx = {
      cwd,
      modelRegistry: { getApiKeyForProvider: async () => apiKey }
    } as unknown as ExtensionToolContext;
    const path = "meeting.wav";
    try {
      await synthesizeTool.execute("speak", {
        text: "The meeting is on Friday morning.",
        path,
        model: `timbre-v${version}`,
        language: "en-IN"
      }, undefined, undefined, ctx);
      const audio = await readFile(join(cwd, path));
      expect(audio.toString("ascii", 0, 4)).toBe("RIFF");
      expect(audio.byteLength).toBeGreaterThan(44);

      const result = await transcribeTool.execute("transcribe", {
        path,
        model: `prisma-v${version}`
      }, undefined, undefined, ctx);
      expect(result.content[0].text).toMatch(/friday/i);
    } finally {
      await rm(cwd, { recursive: true, force: true });
    }
  },
  125_000
);
