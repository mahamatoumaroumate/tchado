"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function PasswordForm() {
  const [pending, setPending] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const currentPassword = String(data.get("currentPassword"));
    const newPassword = String(data.get("newPassword"));
    const confirm = String(data.get("confirm"));

    if (newPassword.length < 8) {
      return setMsg({ ok: false, text: "New password must be at least 8 characters." });
    }
    if (newPassword !== confirm) {
      return setMsg({ ok: false, text: "Passwords do not match." });
    }

    setPending(true);
    setMsg(null);
    const { error } = await authClient.changePassword({
      currentPassword,
      newPassword,
      revokeOtherSessions: true,
    });
    setPending(false);

    if (error) {
      setMsg({ ok: false, text: error.message ?? "Could not change password." });
    } else {
      setMsg({ ok: true, text: "Password changed. Other devices were signed out." });
      form.reset();
    }
  }

  const input = "w-full rounded-lg border px-3 py-2 text-sm";

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium">Current password</label>
        <input name="currentPassword" type="password" required className={input} />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">New password</label>
        <input name="newPassword" type="password" required className={input} />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Confirm new password</label>
        <input name="confirm" type="password" required className={input} />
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
        {pending ? "Updating…" : "Change password"}
      </button>
    </form>
  );
}
