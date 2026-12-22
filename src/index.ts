import { synthesizeTool } from "./synthesize.ts";
import { transcribeTool } from "./transcribe.ts";
import {
  createProvider,
  envApiKeyAuth,
  type Provider
} from "@earendil-works/pi-ai";

import {
  openAICompletionsApi
} from "@earendil-works/pi-ai/compat";

import type {
  ExtensionAPI
} from "@earendil-works/pi-coding-agent";

import {
  DEFAULT_BASE_URL,
  PROVIDER_ID,
  PROVIDER_NAME,
  seedModels
} from "./models.ts";

export function createGnaniProvider():
  Provider<"openai-completions"> {
  return createProvider({
    id: PROVIDER_ID,
    name: PROVIDER_NAME,
    baseUrl: DEFAULT_BASE_URL,
    auth: {
      apiKey: envApiKeyAuth(
        "Gnani API key",
        ["GNANI_API_KEY"]
      )
    },
    models: seedModels(),
    api: openAICompletionsApi()
  });
}

export default function gnani(pi: ExtensionAPI): void {
  pi.registerProvider(createGnaniProvider());
  pi.registerTool(transcribeTool);
  pi.registerTool(synthesizeTool);
}
