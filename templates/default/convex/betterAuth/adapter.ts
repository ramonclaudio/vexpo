import { passkey } from "@better-auth/passkey";
import { createApi } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { anonymous, twoFactor, username } from "better-auth/plugins";

import schema from "./schema";

export const {
  create,
  findOne,
  findMany,
  updateOne,
  updateMany,
  deleteOne,
  deleteMany,
  consumeOne,
  incrementOne,
} = createApi(schema, () => ({
  rateLimit: { storage: "database" },
  plugins: [
    anonymous(),
    twoFactor(),
    username(),
    passkey(),
    convex({ authConfig: { providers: [{ applicationID: "convex", domain: "" }] } }),
  ],
}));
