import { expect, it } from "vitest";
import { stream, type Provider, endpoints } from "./providers";

const provider = process.env.NEURA_TEST_PROVIDER;
const model = process.env.NEURA_TEST_MODEL;
it.skipIf(!provider || !model)(
  "streams a synthetic prompt from the explicitly configured provider",
  async () => {
    if (!provider || !Object.hasOwn(endpoints, provider) || !model)
      throw Error("Invalid provider or model");
    let characters = 0;
    for await (const text of stream(
      {
        provider: provider as Provider,
        model,
        key: process.env.NEURA_TEST_KEY ?? "",
        endpoint: process.env.NEURA_TEST_ENDPOINT ?? "",
      },
      "Reply with the word ready.",
      AbortSignal.timeout(45000),
    )) {
      characters += text.length;
    }
    expect(characters).toBeGreaterThan(0);
  },
  50000,
);
