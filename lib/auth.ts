import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "@/lib/prisma";

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: { enabled: true },
  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "BUYER",
        input: false, // users can't set their own role at sign-up
      },
    },
  },
  plugins: [nextCookies()], // keep this last
});


// Later For Code Email Verification

// export const auth = betterAuth({
//   database: prismaAdapter(prisma, { provider: "postgresql" }),
//   emailAndPassword: {
//     enabled: true,
//     requireEmailVerification: true,
//   },
//   emailVerification: {
//     sendOnSignUp: true,
//     autoSignInAfterVerification: true,
//     sendVerificationEmail: async ({ user, url }) => {
//       // send `url` to user.email with your email provider
//     },
//   },
//   user: {
//     additionalFields: {
//       role: { type: "string", defaultValue: "BUYER", input: false },
//     },
//   },
//   plugins: [nextCookies()],
// });