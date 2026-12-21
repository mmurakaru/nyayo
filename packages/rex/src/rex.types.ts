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

export type Session = {
  session_id: string;
  label: string;
};

export type SessionListScript =
  `return rex.call(${'"session.list"' | "'session.list'"})${"" | "\n" | "\r\n"}`;
