import { expect, expectTypeOf, test } from "vitest";
import settings from "../settings.toml";

test("the server port has the same value and literal type", () => {
  expect(settings.server.port).toBe(8080);
  expectTypeOf(settings.server.port).toEqualTypeOf<8080>();
});
