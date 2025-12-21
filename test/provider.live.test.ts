import { completeSimple } from "@earendil-works/pi-ai/compat";
import { describe, expect, it } from "vitest";
import { seedModels } from "../src/models.ts";

const apiKey = process.env.GNANI_API_KEY;

describe.skipIf(!apiKey)("Gnani live API", () => {
  it("returns a valid response", async () => {
    const response = await completeSimple(
      seedModels()[0],
      {
        messages: [
          {
            role: "user",
            content: "Reply with only OK.",
            timestamp: Date.now()
          }
        ]
      },
      {
        apiKey,
        maxTokens: 128,
        signal: AbortSignal.timeout(30000)
      }
    );

    expect(response.stopReason, response.errorMessage)
      .toBe("stop");

    expect(
      response.content.some(
        part => part.type === "text" && part.text.trim()
      )
    ).toBe(true);
  }, 35000);
});
