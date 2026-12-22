import { expect, test, vi } from "vitest";

import gnani from "../src/index.ts";

test("Pi registers Gnani AI Evon", () => {
  const registerProvider = vi.fn();

  const registerTool = vi.fn();
  gnani({ registerProvider, registerTool } as never);
  expect(registerTool).toHaveBeenCalledWith(expect.objectContaining({ name: "gnani_transcribe" }));
  expect(registerTool).toHaveBeenCalledWith(expect.objectContaining({ name: "gnani_speak" }));

  expect(registerProvider).toHaveBeenCalledOnce();

  const provider = registerProvider.mock.calls[0][0];

  expect(provider.id).toBe("gnani");

  expect(provider.name).toBe("Gnani AI");

  expect(provider.getModels()[0].id).toBe("evon-v3.5");
});
