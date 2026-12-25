# @looka-info/plugins

Plugin contract and execution helpers for NEURA, a local-first Markdown workspace for web and desktop.

## Install

This package is published to GitHub Packages. Configure the `@looka-info` scope to use the GitHub Packages registry, then install it with your package manager. `zod` v4 is a peer dependency.

## Use

```ts
import { definition, execute } from "@looka-info/plugins";

const plugin = definition.parse({
  id: "local-word-count",
  name: "Word count",
  author: "Example",
  version: "0.1.0",
  minimum: "0.1.0",
  description: "Counts a phrase in the active note.",
  permissions: ["activeText"],
  operation: { type: "count", phrase: "neura" },
});

const result = execute({ plugin, body: "Neura neura" });
```

Supported operations are phrase counting, heading outlines, and Markdown templates. Plugin definitions are validated with Zod, and each operation requires its matching permission.

## License

AGPL-3.0-only. See the repository license.
