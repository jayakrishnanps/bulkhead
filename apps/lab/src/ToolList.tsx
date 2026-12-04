import type { ToolDef } from "@bulkhead/engine";

function formatParams(tool: ToolDef): string {
  return tool.params
    .map((param) => param.name + " (" + param.kind + ")")
    .join(", ");
}

export function ToolList({ tools }: { tools: ToolDef[] }) {
  return (
    <ul>
      {tools.map((tool) => (
        <li key={tool.name}>
          <code>{tool.name}</code>
          {" [" + tool.tags.join(", ") + "] "}
          {tool.description}
          {" Arguments: " + formatParams(tool)}
        </li>
      ))}
    </ul>
  );
}
