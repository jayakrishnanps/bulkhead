export const DEFAULT_PLAN_COUNT = 400;
export const USAGE =
  "Usage: pnpm --filter @bulkhead/cli real <policy-file> [number-of-plans] [output-file]";

const MAX_ARGS = 3;
const COUNT_ERROR =
  "The number of plans must be a whole number of at least 1.";

export type CliArgs = {
  policyPath: string;
  count: number;
  outPath: string | null;
};

export type ParsedArgs =
  | { ok: true; args: CliArgs }
  | { ok: false; message: string };

function parseCount(rawCount: string | undefined): number | null {
  if (rawCount === undefined) {
    return DEFAULT_PLAN_COUNT;
  }
  if (/^[0-9]+$/.test(rawCount) === false) {
    return null;
  }
  const value = Number(rawCount);
  if (Number.isSafeInteger(value) === false || value < 1) {
    return null;
  }
  return value;
}

export function parseArgs(argv: string[]): ParsedArgs {
  const policyPath = argv[0];
  if (
    argv.length === 0 ||
    argv.length > MAX_ARGS ||
    policyPath === undefined
  ) {
    return { ok: false, message: USAGE };
  }
  const count = parseCount(argv[1]);
  if (count === null) {
    return { ok: false, message: COUNT_ERROR };
  }
  const outPath = argv[2] ?? null;
  return {
    ok: true,
    args: { policyPath, count, outPath },
  };
}
