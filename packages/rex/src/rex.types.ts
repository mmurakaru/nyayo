export type ScriptValue =
  | string
  | number
  | boolean
  | null
  | ScriptValue[]
  | { [key: string]: ScriptValue };

export type ScriptOptions = {
  session: string;
  block: string;
  args?: { [key: string]: ScriptValue };
};
