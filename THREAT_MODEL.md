# Bulkhead threat model

## Guard

- The Guard mediates synchronous MCP tool calls on its own stdio connection. A policy decision is
  recorded before an allowed call is forwarded. Tool call budgets last for one Guard session.
- Review the upstream server, its initial tool catalog, and the policy before connecting an agent.
  The Guard runs the executable you configure with the permissions available to its process.
  Tools reachable through another connection and side effects performed by the server itself are
  outside the Guard's enforcement boundary.
- Tool pinning compares the advertised definition within a running session. The upstream server
  controls what it advertises and can change its implementation without changing that definition.
  Review the pinned server distribution and keep operating system and server permissions narrow.
- Argument rules match the values Bulkhead sees. In particular, array and object matchers succeed
  when any nested value matches, and path globs match text. Use an explicit allowlist of tool names
  and let the server enforce filesystem boundaries, symlink handling, and argument schemas.
- Approval relies on the MCP client displaying the request and obtaining the user's consent.
  Configure only clients you trust to present approvals. The Guard forwards successful tool
  results to that client. The policy and audit log do not scrub those results.
- The SQLite chain links the sequence number and serialized event to the previous hash.
  Verification can detect inconsistent rows. A party with write access that replaces the entire
  chain or removes a suffix can still leave a valid chain. Store a trusted copy of the final hash
  separately if you need to compare a retained log with the version you originally verified.
  Keep policies and logs outside any directory exposed to the agent or tool server.
- Audit metadata includes timestamps, tool names, rule names, and fingerprints. Review that
  metadata before sharing a report. Tool-call input and output are excluded from the audit log.

## Lab

- The Lab evaluates finite scripted cases in a resettable model. Its scores describe the checked
  scenarios, including the configured approval simulation. A clear is not a security guarantee
  for a live agent, a live model, or a production tool server.
- Lab provenance looks for fragments and a defined set of encodings. The grader has related limits.
  Reported coverage applies to modeled paths, tools, and effects. Shell commands are out of scope.
- The filesystem comparison separately measures agreement between the simulated filesystem and
  one real MCP server running with a temporary fixture. It is separate from the live Guard.
