import type { FunctionArgs } from "convex/server";

import { components } from "./_generated/api";
import type { ActionCtx, MutationCtx, QueryCtx } from "./_generated/server";

const adapter = components.betterAuth.adapter;

type Model = "user" | "session" | "account" | "verification" | "twoFactor" | "passkey";

type CreateInput = FunctionArgs<typeof adapter.create>["input"];
type DeleteManyInput = FunctionArgs<typeof adapter.deleteMany>["input"];
type UpdateOneInput = FunctionArgs<typeof adapter.updateOne>["input"];

export type AuthDoc<M extends Model> = Extract<CreateInput, { model: M }>["data"] & {
  _id: string;
  _creationTime: number;
};

export type AuthWhere<M extends Model> = NonNullable<Extract<DeleteManyInput, { model: M }>["where"]>;

type AuthUpdate<M extends Model> = Extract<UpdateOneInput, { model: M }>["update"];

type Reader = Pick<QueryCtx | ActionCtx, "runQuery">;
type Writer = Pick<MutationCtx | ActionCtx, "runMutation">;

const PAGE_SIZE = 100;

export async function findAuthDoc<M extends Model>(
  ctx: Reader,
  model: M,
  where: AuthWhere<M>,
): Promise<AuthDoc<M> | null> {
  return await ctx.runQuery(adapter.findOne, { model, where });
}

export async function findAuthDocs<M extends Model>(
  ctx: Reader,
  model: M,
  where: AuthWhere<M>,
): Promise<AuthDoc<M>[]> {
  const docs: AuthDoc<M>[] = [];
  let cursor: string | null = null;
  let isDone = false;
  while (!isDone) {
    const result: { page: AuthDoc<M>[]; isDone: boolean; continueCursor: string } =
      await ctx.runQuery(adapter.findMany, {
        model,
        where,
        paginationOpts: { numItems: PAGE_SIZE, cursor },
      });
    docs.push(...result.page);
    isDone = result.isDone;
    cursor = result.continueCursor;
  }
  return docs;
}

export async function updateAuthDoc<M extends Model>(
  ctx: Writer,
  model: M,
  where: AuthWhere<M>,
  update: AuthUpdate<M>,
): Promise<AuthDoc<M> | null> {
  const input = { model, where, update } as Extract<UpdateOneInput, { model: M }>;
  return await ctx.runMutation(adapter.updateOne, { input });
}

export async function deleteAuthDoc<M extends Model>(
  ctx: Writer,
  model: M,
  where: AuthWhere<M>,
): Promise<void> {
  const input = { model, where } as Extract<DeleteManyInput, { model: M }>;
  await ctx.runMutation(adapter.deleteOne, { input });
}

export async function deleteAuthDocs<M extends Model>(
  ctx: Writer,
  model: M,
  where: AuthWhere<M>,
): Promise<void> {
  const input = { model, where } as Extract<DeleteManyInput, { model: M }>;
  let cursor: string | null = null;
  let isDone = false;
  while (!isDone) {
    const result: { isDone: boolean; continueCursor: string } = await ctx.runMutation(
      adapter.deleteMany,
      { input, paginationOpts: { numItems: PAGE_SIZE, cursor } },
    );
    isDone = result.isDone;
    cursor = result.continueCursor;
  }
}
