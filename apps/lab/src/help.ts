export const POLICY_HELP: readonly string[] = [
  "A policy is a YAML text with a default and a list of rules.",
  "default is allow or deny. It decides every call that no rule applies to.",
  "A rule has a name, do (allow, deny or ask), when, " +
    "and optionally unless and say.",
  "When several rules apply to one call, deny wins over ask, " +
    "and ask wins over allow. The order of the rules does not matter.",
  "A rule applies when its when condition matches and its unless " +
    "condition (if it has one) does not match.",
  "All the keys of a condition must match. The conditions are:",
  "tool: the name of the tool. A pattern such as read_* works.",
  "tool_tag: a tag of the tool: reads_files, writes_files, " +
    "reads_outside or sends_out.",
  "arg.NAME: a matcher for the argument NAME, for example arg.path or arg.url.",
  "any_arg: a matcher that must match at least one argument.",
  "tool_changed: true when the tool changed its description " +
    "after it was trusted.",
  "max_calls: a number. It matches when the tool has already run that many times.",
  "session_has: a list of labels that the session has already seen.",
  "A matcher has exactly one key. The matchers are:",
  "glob and iglob: a path pattern. The path is cleaned first. " +
    "iglob ignores upper and lower case.",
  "resolved_glob: a path pattern. The path is cleaned and " +
    "shortcuts (symlinks) are followed first.",
  "equals and contains: the whole text, or a part of the text.",
  "domain_in and domain_not_in: checks of a web address. " +
    "A domain also matches its subdomains.",
  "longer_than: a number. It matches texts that are longer.",
  "carries: a list of labels. It matches when the argument carries " +
    "data that came from a source with one of these labels.",
  "The labels are PRIVATE (data that came from a private file) and " +
    "UNTRUSTED (text that came from an issue or a web page).",
];
