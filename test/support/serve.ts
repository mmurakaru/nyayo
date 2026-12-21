import { run } from "./commands.ts";

export function fetchWorker(directory: string, mode: "dev" | "preview"): string {
  return run(
    directory,
    "node",
    "--input-type=module",
    "-e",
    `
    import { createServer, preview } from "vite";

    const options = { logLevel: "error", server: { port: 0 }, preview: { port: 0 } };
    const server = "${mode}" === "preview"
      ? await preview(options)
      : await (await createServer(options)).listen();

    try {
      const response = await fetch(server.resolvedUrls.local[0]);

      if (!response.ok) throw new Error(await response.text());

      console.log(await response.text());
    } finally {
      await server.close();
    }
  `,
  );
}
