import { execFile } from "node:child_process";

import type {
  BlockHandle,
  BlockInspect,
  BlockMethodArgs,
  BlockMethods,
  BlockOptions,
  BlockPlugin,
  CreateBlockOptions,
  CreatedBlock,
  ScriptOptions,
  ScriptValue,
  Session,
  SessionListScript,
} from "./rex.types.ts";

export type {
  BlockHandle,
  BlockInspect,
  BlockMethod,
  BlockMethods,
  BlockOptions,
  BlockPlugin,
  CreateBlockOptions,
  ScriptOptions,
  ScriptValue,
  Session,
} from "./rex.types.ts";

export function runScript(
  source: SessionListScript,
  options: ScriptOptions,
): Promise<{ sessions: Session[] | null }>;
export function runScript(source: string, options: ScriptOptions): Promise<ScriptValue>;
export async function runScript(source: string, options: ScriptOptions): Promise<ScriptValue> {
  const { session, block: pane, args = {} } = options;

  if (!session.trim() || !pane.trim()) throw new TypeError("Select a Rex session and block.");

  return invoke(
    ["do", "-", "-s", session, "-b", pane, "--args", JSON.stringify(args), "--json"],
    source,
  );
}

export async function createBlock(flavor: string, options: CreateBlockOptions): Promise<string> {
  const { session, label } = options;

  if (!session.trim() || !flavor.trim()) throw new TypeError("Select a Rex session and flavor.");

  const argumentsList = ["block", "new", "-s", session, "--json"];

  if (label?.trim()) argumentsList.push("--label", label);

  argumentsList.push(flavor);

  // SAFETY: Rex prints the create-block reply as JSON with block_ids.
  const created = (await invoke(argumentsList)) as CreatedBlock | null;
  const createdId = created?.block_ids[0];

  if (!createdId) throw new TypeError("Rex did not create a block.");

  return createdId;
}

export async function inspectBlock(options: BlockOptions): Promise<BlockInspect> {
  const { session, block: pane } = options;

  if (!session.trim() || !pane.trim()) throw new TypeError("Select a Rex session and block.");

  // SAFETY: Rex prints the inspect reply as JSON with block and api fields.
  return (await invoke(["block", "inspect", "-s", session, pane, "--json"])) as BlockInspect;
}

export async function callBlock(
  method: string,
  args: BlockMethodArgs,
  options: BlockOptions,
): Promise<ScriptValue> {
  const { session, block: pane } = options;

  if (!session.trim() || !pane.trim()) throw new TypeError("Select a Rex session and block.");

  if (!method.trim()) throw new TypeError("Select a Rex block method.");

  return invoke(["block", "call", "-s", session, "-b", pane, method, JSON.stringify(args)]);
}

export function block<Methods extends BlockMethods>(
  plugin: BlockPlugin<Methods>,
  options: BlockOptions,
): BlockHandle<Methods> {
  // SAFETY: The handle starts empty and receives one caller per plugin method.
  const handle = {} as BlockHandle<Methods>;

  for (const method of Object.keys(plugin.methods)) {
    // SAFETY: Object.keys returns the plugin method names.
    handle[method as keyof Methods & string] = (args) => callBlock(method, args, options);
  }

  return handle;
}

async function invoke(argumentsList: string[], input?: string): Promise<ScriptValue> {
  const output = await new Promise<string>((resolve, reject) => {
    const child = execFile("rex", argumentsList, { encoding: "utf8" }, (error, stdout) => {
      if (error) reject(error);
      else resolve(stdout);
    });

    child.stdin?.on("error", reject);
    child.stdin?.end(input);
  });

  return output.trim() ? JSON.parse(output) : null;
}
