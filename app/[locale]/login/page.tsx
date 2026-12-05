"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function LoginPage() {
  const { locale } = useParams<{ locale: string }>();
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

 async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
  e.preventDefault();
  setError("");
  setPending(true);

  const fd = new FormData(e.currentTarget);
  const email = String(fd.get("email"));
  const password = String(fd.get("password"));

  const { data, error } =
    mode === "signin"
      ? await authClient.signIn.email({ email, password })
      : await authClient.signUp.email({
          email,
          password,
          name: String(fd.get("name") || email.split("@")[0]),
        });

  setPending(false);
  if (error || !data) return setError(error?.message ?? "Something went wrong");

  if (data.user.role === "ADMIN") {
    router.push(`/${locale}/admin/dashboard`);
  } else {
    // Non-admins go back to where they came from (e.g. after clicking a heart), else home
    const next = new URLSearchParams(window.location.search).get("next");
    const safeNext = next && next.startsWith("/") && !next.startsWith("//");
    router.push(safeNext ? next : `/${locale}`);
  }
  router.refresh();
}

  const cls = "w-full rounded-md border px-3 py-2 text-sm";

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
      <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4 rounded-lg border bg-white p-6">
        <h1 className="text-xl font-semibold">{mode === "signin" ? "Sign in" : "Create account"}</h1>

        {error && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}

        {mode === "signup" && <input name="name" placeholder="Name" required className={cls} />}
        <input name="email" type="email" placeholder="Email" required className={cls} />
        <input name="password" type="password" placeholder="Password (min 8 chars)" minLength={8} required className={cls} />

        <button disabled={pending} className="w-full rounded-md bg-black px-4 py-2 text-sm text-white disabled:opacity-50">
          {pending ? "…" : mode === "signin" ? "Sign in" : "Sign up"}
        </button>

        <button
          type="button"
          onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
          className="w-full text-center text-sm text-gray-600 hover:underline"
        >
          {mode === "signin" ? "No account? Sign up" : "Have an account? Sign in"}
        </button>
      </form>
    </div>
  );
}