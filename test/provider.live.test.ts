import { execFileSync } from "node:child_process";
import { randomInt } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createModels } from "@earendil-works/pi-ai";
import { expect, test } from "vitest";
import { createGnaniProvider } from "../src/index.ts";

if (!process.env.GNANI_API_KEY) throw new Error("Set GNANI_API_KEY to run the live tests.");

test.each(["off", "medium"] as const)(
  "Pi streams Evon with thinking %s",
  async level => {
    const models = createModels();
    const provider = createGnaniProvider();
    models.setProvider(provider);
    const [model] = provider.getModels();
    const stream = models.streamSimple(model, {
      messages: [{
        role: "user",
        content: "What is 12 times 7? Answer with the number only.",
        timestamp: Date.now()
      }]
    }, {
      reasoning: level === "off" ? undefined : level,
      signal: AbortSignal.timeout(45_000)
    });
    let text = "";
    let thinking = false;
    for await (const event of stream) {
      if (event.type === "text_delta") text += event.delta;
      if (event.type === "thinking_delta") thinking = true;
    }
    const answer = await stream.result();
    expect(answer.stopReason, answer.errorMessage).toBe("stop");
    expect(answer.usage.totalTokens).toBeGreaterThan(0);
    expect(text).toContain("84");
    expect(thinking).toBe(level !== "off");
  },
  50_000
);

test("Evon uses Pi's read tool and answers from its result", async () => {
  const cwd = await mkdtemp(join(tmpdir(), "gnani-pi-"));
  try {
    const token = `ORCHID-${randomInt(100000, 1000000)}`;
    await writeFile(join(cwd, "sample.txt"), `Project release identifier: ${token}\n`);
    const stdout = execFileSync("pi", [
      "-e", process.cwd(), "--model", "gnani/evon-v3.5", "--thinking", "off",
      "--no-session", "--no-mcp", "--no-skills", "--no-context-files", "--no-approve",
      "--tools", "read", "--print", "Use the read tool to inspect sample.txt and return only the project release identifier."
    ], {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      env: {
        PATH: process.env.PATH,
        HOME: cwd,
        PI_CODING_AGENT_DIR: join(cwd, "profile"),
        PI_OFFLINE: "1",
        GNANI_API_KEY: process.env.GNANI_API_KEY
      },
      timeout: 60_000
    });
    expect(stdout).toContain(token);
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
}, 65_000);
