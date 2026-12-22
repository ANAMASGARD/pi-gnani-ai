import type { Model } from "@earendil-works/pi-ai";

export const PROVIDER_ID = "gnani";

export const PROVIDER_NAME = "Gnani AI";

export const DEFAULT_BASE_URL = "https://api.vachana.ai/v1";

export const MODEL_ID = "evon-v3.5";

export function seedModels(
  baseUrl = DEFAULT_BASE_URL
): Model<"openai-completions">[] {
  return [
    {
      id: MODEL_ID,
      name: "Gnani Evon v3.5",
      provider: PROVIDER_ID,
      baseUrl,
      api: "openai-completions",
      input: ["text"],
      reasoning: true,
      contextWindow: 65536,
      maxTokens: 16384,
      cost: {
        input: 0.15055523,
        output: 0.59146698,
        cacheRead: 0.04301578,
        cacheWrite: 0
      },
      // Evon treats all enabled efforts alike. Budgets give Pi's levels distinct
      // limits while leaving room for an answer within the 16K output window.
      thinkingLevelMap: { off: "none" },
      samplingParamsByThinkingLevel: {
        minimal: { reasoning_budget: 1024 },
        low: { reasoning_budget: 2048 },
        medium: { reasoning_budget: 8192 },
        high: { reasoning_budget: 12288 }
      },
      compat: {
        thinkingFormat: "openai",
        supportsReasoningEffort: true,
        supportsDeveloperRole: false,
        supportsUsageInStreaming: true,
        supportsLongCacheRetention: false,
        supportsStore: false,
        maxTokensField: "max_tokens"
      }
    }
  ];
}
