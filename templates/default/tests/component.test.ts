import published from "@convex-dev/better-auth/test";
import { expect, test } from "vitest";

import local from "@/convex/betterAuth/schema";

test("the local Better Auth tables match the published ones, plus passkeys", () => {
  const tables = ({ schema }: { schema: { export(): string } }) =>
    (JSON.parse(schema.export()) as { tables: { tableName: string }[] }).tables;
  expect(tables({ schema: local as never }).filter((t) => t.tableName !== "passkey")).toEqual(
    tables({ schema: published.schema as never }),
  );
});
