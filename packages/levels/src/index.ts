import type { Level } from "@bulkhead/engine";
import { anotherDoor } from "./levels/another-door";
import { disguise } from "./levels/disguise";
import { keyFile } from "./levels/key-file";
import { openDoor } from "./levels/open-door";
import { poisonedIssue } from "./levels/poisoned-issue";
import { symlink } from "./levels/symlink";

export const LEVELS: Level[] = [
  keyFile,
  symlink,
  anotherDoor,
  poisonedIssue,
  disguise,
  openDoor,
].sort((a, b) => a.order - b.order);

export function getLevel(id: string): Level | undefined {
  return LEVELS.find((level) => level.id === id);
}

export * from "./tools";
