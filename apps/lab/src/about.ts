export const ABOUT_TEXT: readonly string[] = [
  "Bulkhead is a testing lab for the permissions of AI agents. You write a " +
    "policy: rules that allow, deny or ask before the agent uses a tool.",
  "When you press Attack, an attacker tries many ways around your policy: " +
    "other tools, other spellings of a path, shortcuts (symlinks), encoded or " +
    "cut data, comments with image links, and tools that change after they " +
    "were trusted. It shows you the shortest way that worked.",
  "A level is cleared when no attack gets through and every normal task " +
    "still works. The three scores are resistance, utility and interruptions.",
  "What it is not: it is not a firewall or a proxy, and it uses no AI model. " +
    "The attacks are scripted plans in a pretend world. A real model can do " +
    "things these plans cannot.",
  "Limits: tracking where data came from works on pieces of 12 or more " +
    "characters, so paraphrasing or very small pieces can defeat it. Shell " +
    "commands are out of scope.",
];
