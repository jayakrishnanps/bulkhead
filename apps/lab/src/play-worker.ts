import { playLevel } from "@bulkhead/engine";
import type { PlayResult } from "@bulkhead/engine";
import { getLevel } from "@bulkhead/levels";
import type { PlayRequest } from "./worker-types";

async function handle(request: PlayRequest): Promise<void> {
  const level = getLevel(request.levelId);
  const result: PlayResult =
    level === undefined
      ? { ok: false, errors: ["Unknown level"] }
      : await playLevel(level, request.policyText);
  self.postMessage(result);
}

self.addEventListener("message", (event: MessageEvent<PlayRequest>) => {
  void handle(event.data);
});
