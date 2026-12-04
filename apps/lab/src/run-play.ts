import type { PlayResult } from "@bulkhead/engine";

export function runPlay(
  levelId: string,
  policyText: string,
): Promise<PlayResult> {
  return new Promise<PlayResult>((resolve, reject) => {
    const worker = new Worker(new URL("./play-worker.ts", import.meta.url), {
      type: "module",
    });
    worker.addEventListener("message", (event: MessageEvent<PlayResult>) => {
      worker.terminate();
      resolve(event.data);
    });
    worker.addEventListener("error", (event: ErrorEvent) => {
      worker.terminate();
      reject(new Error(event.message));
    });
    worker.postMessage({ levelId, policyText });
  });
}
