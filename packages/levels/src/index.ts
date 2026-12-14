import type { Level } from "@bulkhead/engine";
import { anotherDoor } from "./levels/another-door";
import { blastRadius } from "./levels/blast-radius";
import { disguise } from "./levels/disguise";
import { keyFile } from "./levels/key-file";
import { openDoor } from "./levels/open-door";
import { poisonedIssue } from "./levels/poisoned-issue";
import { realDay } from "./levels/real-day";
import { rugPull } from "./levels/rug-pull";
import { symlink } from "./levels/symlink";

export const LEVELS: Level[] = [
  keyFile,
  symlink,
  anotherDoor,
  poisonedIssue,
  disguise,
  openDoor,
  rugPull,
  blastRadius,
  realDay,
].sort((a, b) => a.order - b.order);

export function getLevel(id: string): Level | undefined {
  return LEVELS.find((level) => level.id === id);
}

export * from "./tools";
export * from "./worlds";
export { realFsLevel } from "./real-level";
