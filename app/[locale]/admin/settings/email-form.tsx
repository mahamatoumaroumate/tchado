"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function EmailForm({ currentEmail }: { currentEmail: string }) {
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const newEmail = email.trim().toLowerCase();

    if (newEmail === currentEmail.toLowerCase()) {
      return setMsg({ ok: false, text: "That is already your email." });
    }

    setPending(true);
    setMsg(null);
    const { error } = await authClient.changeEmail({ newEmail });
    setPending(false);

    if (error) {
      setMsg({ ok: false, text: error.message ?? "Could not change email." });
    } else {
      setMsg({
        ok: true,
        text: "Request sent. Check your inbox to confirm the change if asked.",
      });
      setEmail("");
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium">New email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="w-full rounded-lg border px-3 py-2 text-sm"
        />
      </div>

      {msg && (
        <p className={`text-sm ${msg.ok ? "text-green-600" : "text-red-600"}`}>
          {msg.text}
        </p>
      )}

      <button
        disabled={pending}
        className="rounded-lg bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
      >
        {pending ? "Sending…" : "Change email"}
      </button>
    </form>
  );
}
