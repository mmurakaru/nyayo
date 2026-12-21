export type Signature = {
  name: string;
  parameters: string[];
  required: number;
  result: string;
};

export type InspectionFailure = {
  line: number;
  message: string;
};
