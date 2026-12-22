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

export type BlockOptions = {
  session: string;
  block: string;
};

export type CreateBlockOptions = {
  session: string;
  label?: string;
};

export type BlockMethodArgs = { [key: string]: ScriptValue | undefined };

export type BlockMethod<Args extends BlockMethodArgs = BlockMethodArgs> = {
  description?: string;
  args: Args;
};

export type BlockMethods = { [name: string]: BlockMethod };

export type BlockPlugin<Methods extends BlockMethods = BlockMethods> = {
  name: string;
  title: string;
  methods: Methods;
};

export type BlockHandle<Methods extends BlockMethods> = {
  [Name in keyof Methods]: (args: Methods[Name]["args"]) => Promise<ScriptValue>;
};

export type BlockInspect = {
  session_id: string;
  block: {
    block_id: string;
    label: string;
    creator_name: string;
    flavor: string;
  };
  api: {
    methods?: {
      [name: string]: {
        description?: string;
      };
    };
  };
};

export type CreatedBlock = {
  block_ids: string[];
};
