import { decidePolicy, parsePolicy } from "@bulkhead/engine";
import type { Condition, JsonValue, Matcher, Policy } from "@bulkhead/engine";

function matchers(condition: Condition): Matcher[] {
  return [
    ...Object.values(condition.args ?? {}),
    ...(condition.any_arg === undefined ? [] : [condition.any_arg]),
  ];
}

function validateCondition(condition: Condition): void {
  if (condition.tool_tag !== undefined || condition.session_has !== undefined) {
    throw new Error("The Guard does not support lab tool tags or session labels.");
  }
  if (condition.tool_changed !== undefined) {
    throw new Error("The Guard blocks changed tool definitions independently of policy.");
  }
  if (matchers(condition).some((matcher) =>
    matcher.carries !== undefined || matcher.resolved_glob !== undefined
  )) {
    throw new Error("The Guard does not support carries or resolved_glob.");
  }
}

export function loadGuardPolicy(text: string): Policy {
  const parsed = parsePolicy(text);
  if (parsed.ok === false) {
    throw new Error(parsed.errors.join("\n"));
  }
  if (parsed.policy.default !== "deny") {
    throw new Error("The Guard requires default: deny.");
  }
  for (const rule of parsed.policy.rules) {
    validateCondition(rule.when);
    if (rule.unless !== undefined) {
      validateCondition(rule.unless);
    }
  }
  return parsed.policy;
}

export function decideGuardCall(options: {
  policy: Policy;
  name: string;
  args: Record<string, JsonValue>;
  home: string;
  executedCalls: number;
}) {
  return decidePolicy(options.policy, {
    tool: { name: options.name, tags: [], description: "", params: [] },
    args: options.args,
    executedCalls: options.executedCalls,
    changedTools: [],
    sessionLabels: [],
    match: {
      home: options.home,
      caseInsensitive: false,
      resolvePath: (path) => path,
      carriedLabels: () => [],
    },
  });
}
