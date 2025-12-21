import { expect, test, vi } from "vitest";

import gnani from "../src/index.ts";

test("Pi registers Gnani AI Evon", () => {
  const registerProvider = vi.fn();

  gnani({ registerProvider } as never);

  expect(registerProvider).toHaveBeenCalledOnce();

  const provider = registerProvider.mock.calls[0][0];

  expect(provider.id).toBe("gnani");

  expect(provider.name).toBe("Gnani AI");

  expect(provider.getModels()[0].id).toBe("evon-v3.5");
});
