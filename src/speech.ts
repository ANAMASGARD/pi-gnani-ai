import { realpath } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";
import type { ExtensionContext } from "@earendil-works/pi-coding-agent";
import { PROVIDER_ID } from "./models.ts";

export async function workspacePath(cwd: string, path: string): Promise<string> {
  const root = await realpath(cwd);
  const target = await realpath(resolve(root, path));
  const name = relative(root, target);
  if (isAbsolute(name) || name === ".." || name.startsWith(".." + sep)) {
    throw new Error("Choose a path inside the Pi working directory.");
  }
  return target;
}

const statusHints: Record<number, string> = {
  401: "Check your Gnani API key.",
  403: "Check your Gnani account permissions and available credits.",
  429: "Check your quota or retry later."
};

export async function speechRequest(
  ctx: ExtensionContext,
  path: string,
  body: FormData | string,
  signal?: AbortSignal
): Promise<Response> {
  const key = await ctx.modelRegistry.getApiKeyForProvider(PROVIDER_ID);
  if (!key) {
    throw new Error("Run /login gnani or set GNANI_API_KEY first.");
  }

  const headers = new Headers({ "X-API-Key-ID": key });
  if (typeof body === "string") headers.set("Content-Type", "application/json");
  const timeout = AbortSignal.timeout(60_000);
  const response = await fetch(`https://api.vachana.ai${path}`, {
    method: "POST",
    redirect: "error",
    headers,
    body,
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout
  });
  if (!response.ok) {
    const hint = statusHints[response.status];
    throw new Error(`Gnani ${path} failed (HTTP ${response.status}).${hint ? " " + hint : ""}`);
  }
  return response;
}
