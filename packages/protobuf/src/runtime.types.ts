export type Codec<Message> = {
  encode(value: Partial<Message>): Uint8Array;
  decode(bytes: Uint8Array): Message;
};
