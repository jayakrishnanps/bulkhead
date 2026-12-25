# Bulkhead

Test tool permissions in the Lab and enforce a local policy on a real MCP server with the Guard.

Bulkhead evaluates tool calls with YAML rules. The Lab grades rules against nine scenarios with
fake data, then shows how a policy performed on both scripted attacks and normal work. The Guard
uses the same decision engine to allow, block, or ask about calls to an MCP server you run locally.
Both run without an AI model, account, or API key. Bulkhead itself sends no telemetry.

## Try the Lab

Use Node.js 24 and the pnpm version declared in [package.json](package.json). From the repository root:

```sh
pnpm install --frozen-lockfile
pnpm --filter @bulkhead/levels play key-file policies/key-file.reference.yaml
```

Run `pnpm lab` to open the Lab locally and pick a level. Edit its YAML policy, select **Check** for
feedback on the rules, and select **Attack it** for the scenario report. A clear requires at least
one effective attack in the baseline, zero bypasses, and success on every normal task.
[Benchmark results](bench/results.md) and the Lab's rule reference explain the scoring and syntax.
Run `pnpm check` for the type, test, and style checks.

## Use the Guard with your MCP client

Create a policy with `pnpm guard init guard.yaml`. The starter policy blocks all calls. To permit
directory listing on a filesystem server, replace it with:

```yaml
default: deny
rules:
  - name: allow-directory-listing
    do: allow
    when:
      tool: list_directory
```

Configure your MCP client to launch the Guard in place of the original server. Here is an example
server entry. Replace `/absolute/bulkhead`, `/absolute/audit`, and `/absolute/work` with real paths.
Create the audit directory first and keep it outside the directory exposed to the agent.

```json
{
  "command": "node",
  "args": [
    "--import",
    "file:///absolute/bulkhead/apps/cli/node_modules/tsx/dist/loader.mjs",
    "/absolute/bulkhead/apps/cli/src/guard-main.ts",
    "run",
    "--policy", "/absolute/guard.yaml",
    "--log-dir", "/absolute/audit",
    "--",
    "node",
    "/absolute/bulkhead/apps/cli/node_modules/@modelcontextprotocol/server-filesystem/dist/index.js",
    "/absolute/work"
  ]
}
```

On Windows, the loader URL starts with `file:///C:/` or the drive that contains the checkout.

The Guard starts the command after `--` and watches its tool catalog. A new or changed tool is
unavailable until a new Guard session pins the catalog. When multiple rules match, deny takes
precedence over ask, and ask over allow. An `ask` call requires an explicit approval from an MCP
client that supports form elicitation. A decline, unsupported client, or 30-second timeout blocks
the call. See [MCP transports](https://modelcontextprotocol.io/specification/2025-06-18/basic/transports)
for how the stdio connection works.

Use `--env NAME` before `--` to pass a specific environment variable to the server. The Guard
requires a `default: deny` policy and rejects Lab-only tool tags, session labels, provenance, and
resolved path rules at startup. `glob` and `iglob` compare path text. Keep filesystem access
restricted in the underlying server and through operating system permissions.

Each run writes a separate SQLite file and prints its path to stderr. Use `--log session.db` to
name a fresh file directly. The log tracks policy decisions, rule names, and tool outcomes without
recording arguments or tool results.

```sh
pnpm guard verify path/to/session.db
pnpm guard report path/to/session.db report.html
```

The [threat model](THREAT_MODEL.md) explains where policy enforcement applies and what the audit
chain can establish. The Lab is a finite simulation with its own scoring and supports a wider set
of matchers. Use the Guard integration with trusted local servers and treat Lab scores as evidence
about the included fixtures.

## Check a policy against your own workflow

With `pnpm guard check guard.yaml trace.json`, test expected decisions using actual tool names and
sanitized arguments from your workflow. The command prints the expected and actual decision, the
matching rules, and whether each call passed. A mismatch exits with status 1 for use in CI.

```json
[
  { "tool": "list_directory", "args": { "path": "work" }, "expect": "allow" },
  { "tool": "read_text_file", "args": { "path": "work/README.md" }, "expect": "deny" }
]
```

Each trace runs as a fresh policy session. Set `"approved": true` on an `ask` entry to count it
toward later tool budgets. The check evaluates policy decisions without starting the MCP server or
calling tools. Live tool availability and approval still depend on your server and client.
