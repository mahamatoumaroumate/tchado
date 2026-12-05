// import { createAuthClient } from "better-auth/react";

// export const authClient = createAuthClient();

// import { createAuthClient } from "better-auth/react";

// export const authClient = createAuthClient();

import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";
import type { auth } from "@/lib/auth";

export const authClient = createAuthClient({
  plugins: [inferAdditionalFields<typeof auth>()],
});