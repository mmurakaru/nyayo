import protobuf from "protobufjs/light.js";
export type { Codec } from "./runtime.types.ts";

export function bind(schema: string) {
  const root = protobuf.Root.fromJSON(JSON.parse(schema)).resolveAll();

  return (name: string) => {
    const type = root.lookupType(name);

    return {
      encode(value: Parameters<protobuf.Type["fromObject"]>[0]): Uint8Array {
        const message = type.fromObject(value);
        const problem = type.verify(message);

        if (problem) throw new TypeError(problem);

        return type.encode(message).finish();
      },
      decode(bytes: Uint8Array): object {
        const message = type.decode(bytes);

        return type.toObject(message, { defaults: true, longs: String });
      },
    };
  };
}
