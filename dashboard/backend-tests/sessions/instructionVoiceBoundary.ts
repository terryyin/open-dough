// The production instruction transcription boundary on a plain loopback HTTP
// server, with OpenAI's transcription endpoint answered by a loopback provider.
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import type { Connect } from "vite";
import { onTestFinished, vi } from "vitest";
import { installInstructionTranscriptionMiddleware } from "../../server/instructionTranscriptionBoundary.ts";
import { instructionTranscriptionEndpoint } from "../../src/instructionTranscription.ts";
import { voiceProvider } from "../../test-support/support/voiceProvider.ts";

export async function startVoiceProvider() {
  const provider = await voiceProvider();
  onTestFinished(() => provider.close());
  vi.stubEnv("HOME", path.join(provider.machine, "home"));
  const vendorFetch = globalThis.fetch;
  vi.stubGlobal("fetch", (input: string | URL | Request, init?: RequestInit) =>
    vendorFetch(
      (input instanceof Request ? input.url : String(input)) ===
        "https://api.openai.com/v1/audio/transcriptions"
        ? provider.url
        : input,
      init,
    ),
  );
  return provider;
}

// Installed with the HTTP server it answers on and closed the way the
// Dashboard closes it.
export async function startInstructionVoiceBoundary(
  server: Server = createServer(),
) {
  let handler: Connect.NextHandleFunction | undefined;
  const cleanup = await installInstructionTranscriptionMiddleware(
    {
      use(next: Connect.NextHandleFunction) {
        handler = next;
      },
    },
    server,
  );
  server.on("request", (req, res) => {
    handler?.(req, res, () => {
      res.writeHead(404).end();
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseURL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const close = async () => {
    await (typeof cleanup === "function" ? cleanup() : cleanup.close());
    server.closeAllConnections();
    await new Promise((resolve) => {
      server.close(resolve);
    });
  };
  onTestFinished(close);
  return {
    url: new URL(instructionTranscriptionEndpoint, baseURL).href,
    headers: { Origin: baseURL, "Content-Type": "audio/webm" },
    close,
  };
}
