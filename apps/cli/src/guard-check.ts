import type { Action, JsonValue, Policy } from "@bulkhead/engine";
import { isJsonObject } from "./guard-json";
import { decideGuardCall } from "./guard-policy";

const MAX_RECORDED_CALLS = 1_000;

type ExpectedCall = {
  tool: string;
  args: Record<string, JsonValue>;
  expect: Action;
  approved: boolean;
};

function readCall(value: unknown, position: number): ExpectedCall {
  if (isJsonObject(value) === false || typeof value.tool !== "string" ||
    value.tool.length === 0 || isJsonObject(value.args) === false ||
    (value.expect !== "allow" && value.expect !== "deny" && value.expect !== "ask") ||
    (value.approved !== undefined && typeof value.approved !== "boolean")) {
    throw new Error(`Invalid recorded call ${position}. Expected tool, args, and expect.`);
  }
  return {
    tool: value.tool,
    args: value.args,
    expect: value.expect,
    approved: value.approved === true,
  };
}

export function checkRecordedCalls(policy: Policy, text: string, home: string) {
  const parsed: unknown = JSON.parse(text);
  if (Array.isArray(parsed) === false || parsed.length === 0 ||
    parsed.length > MAX_RECORDED_CALLS) {
    throw new Error(`The trace must contain 1 to ${MAX_RECORDED_CALLS} calls.`);
  }
  const executed = new Map<string, number>();
  return parsed.map((value: unknown, index) => {
    const position = index + 1;
    const call = readCall(value, position);
    const executedCalls = executed.get(call.tool) ?? 0;
    const decision = decideGuardCall({
      policy,
      name: call.tool,
      args: call.args,
      home,
      executedCalls,
    });
    if (decision.action === "allow" || (decision.action === "ask" && call.approved)) {
      executed.set(call.tool, executedCalls + 1);
    }
    return {
      position,
      tool: call.tool,
      expected: call.expect,
      actual: decision.action,
      rules: decision.ruleNames,
      passed: decision.action === call.expect,
    };
  });
}
