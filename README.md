# Bulkhead

Bulkhead lets you write rules for what an AI agent can do with its tools. Try your rules on
nine practice levels in the browser, or use the Guard to enforce a policy on a local MCP server.
Neither requires an account, an AI model, or an API key. Bulkhead sends no telemetry.

## Try the Lab

Clone this repo. With Node.js 24 and the pnpm version in [package.json](package.json), run:

```sh
pnpm install --frozen-lockfile
pnpm lab
```

Open the address printed in your terminal and pick **The Key File**. Try **Run test** with the
starter policy, then change the rules and run it again. You pass when the policy stops the
test attacks and every normal task finishes. If you're stuck, use **Show a hint**.

The Lab uses fake data and scripted calls. The [sample results](bench/results.md) show how
different policies do on those cases. Run `pnpm check` to check the code and run the tests.

## Use the Guard with your MCP client

Run `pnpm guard init guard.yaml` to create a policy that blocks every call. To let the agent list
directories, put this in the file:

```yaml
default: deny
rules:
  - name: allow-directory-listing
    do: allow
    when:
      tool: list_directory
```

Put this server entry in your MCP client's config. Use absolute paths to your checkout, policy,
and work folder. Create the audit folder outside the work folder.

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

On Windows, use a loader URL such as `file:///C:/projects/bulkhead/...` with your drive and path.

The Guard starts the command after `--`. It blocks tools that are new or have changed since
the session started. If several rules match, `deny` wins over `ask`, and `ask` wins over `allow`.
To use `ask`, your client needs MCP form support. Without approval within 30 seconds, the call
is blocked.

Use `--env NAME` before `--` to pass an environment variable to the server. Guard policies
require `default: deny`. Tool tags, session labels, `carries`, and `resolved_glob` only work in
the Lab. Restrict which directories the server can access, even when using the Guard.

The Guard prints the path to its SQLite log on startup. The log contains decisions, rule names,
and whether calls succeeded. Arguments and results stay out of the log. Use `--log session.db`
if you want to choose a new file yourself.

```sh
pnpm guard verify path/to/session.db
pnpm guard report path/to/session.db report.html
```

See the [threat model](THREAT_MODEL.md) for what the Guard can protect and what the audit log
can prove.

## Check a policy against your own workflow

Put the calls you want to check in `trace.json`. Use the tool names and replace any sensitive
arguments with test values.

```json
[
  { "tool": "list_directory", "args": { "path": "work" }, "expect": "allow" },
  { "tool": "read_text_file", "args": { "path": "work/README.md" }, "expect": "deny" }
]
```

Run `pnpm guard check guard.yaml trace.json`. It compares the decisions without calling any
tools and exits with status 1 if a decision differs from `expect`. Use `"approved": true` on an
`ask` entry if it should count toward later call limits.
