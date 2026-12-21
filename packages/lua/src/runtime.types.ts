export type LuaValue = string | number | boolean | null | undefined;
export type LuaFunction = (...args: LuaValue[]) => LuaValue;
