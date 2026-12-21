import { createMessageConnection } from "vscode-jsonrpc/node";
import { stripTypes } from "./compiler.ts";

import type { Diagnostic, Mapper, Result } from "./mapper.types.ts";
import type {
  CompilerDiagnostic,
  InitializeRequest,
  PositionEncoding,
  TransformRequest,
} from "./server.types.ts";

export function serveMapper(mapper: Mapper): void {
  const connection = createMessageConnection(process.stdin, process.stdout);
  let positionEncoding: PositionEncoding = "utf-16";

  connection.onRequest("initialize", ({ positionEncodings }: InitializeRequest) => {
    positionEncoding = positionEncodings.includes("utf-16") ? "utf-16" : "utf-8";

    return { positionEncoding, diagnosticSource: mapper.name };
  });

  connection.onRequest("openProject", () => ({}));
  connection.onRequest("closeProject", () => null);
  connection.onRequest("transform", async (request: TransformRequest) => {
    const { code, diagnostics = [] } = await transform(mapper, request);

    return {
      extension: ".ts",
      text: code,
      diagnostics: diagnostics.map((problem) =>
        compilerDiagnostic(problem, request.content, positionEncoding),
      ),
    };
  });

  connection.onClose(() => connection.dispose());
  connection.listen();
}

async function transform(mapper: Mapper, { content, fileName }: TransformRequest): Promise<Result> {
  let result: Result;

  try {
    result = await mapper.transform(content, fileName);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);

    return {
      code: "export {};\n",
      diagnostics: [fileError(`transform threw: ${reason}`)],
    };
  }

  if (result.diagnostics?.length) return result;

  const problem = checkRuntimeSyntax(result.code);

  if (!problem) return result;

  return { code: result.code, diagnostics: [problem] };
}

function checkRuntimeSyntax(code: string): Diagnostic | undefined {
  try {
    stripTypes(code);
  } catch (error) {
    if (!(error instanceof Error) || !("code" in error)) return undefined;

    if (error.code !== "ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX") return undefined;

    const [reason] = error.message.split("\n");

    return fileError(`Cannot run the generated module: ${reason}`);
  }

  return undefined;
}

function fileError(message: string): Diagnostic {
  return { message, start: 0, length: 0 };
}

function compilerDiagnostic(
  problem: Diagnostic,
  content: string,
  encoding: PositionEncoding,
): CompilerDiagnostic {
  const start = Math.max(0, Math.min(problem.start, content.length));
  const end = Math.min(content.length, start + Math.max(0, problem.length));
  const useBytes = encoding === "utf-8";

  return {
    messageText: problem.message,
    code: problem.code ?? 1,
    start: useBytes ? Buffer.byteLength(content.slice(0, start)) : start,
    length: useBytes ? Buffer.byteLength(content.slice(start, end)) : end - start,
  };
}
