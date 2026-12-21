export type Scalar = "i32" | "u32" | "f64" | "bool";

export type Signature = {
  name: string;
  parameters: Scalar[];
  result: Scalar;
};
