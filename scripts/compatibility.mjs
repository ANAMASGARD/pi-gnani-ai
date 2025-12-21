import { createGnaniProvider } from "../dist/index.js";

const provider = createGnaniProvider();

if (provider.id !== "gnani") {
  throw new Error("Provider registration failed");
}

if (provider.getModels()[0].id !== "evon-v3.5") {
  throw new Error("Model registration failed");
}

console.log("Gnani AI compatibility test passed");
