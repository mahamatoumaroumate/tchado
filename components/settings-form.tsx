"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, Trash2 } from "lucide-react";

import { authClient } from "@/lib/auth-client";

type Props = {
  locale: string;
  user: {
    name: string;
    email: string;
    image: string | null;
    emailVerified: boolean;
  };
};

type Msg = { type: "ok" | "err"; text: string } | null;

const T = {
  fr: {
    title: "Paramètres du compte",
    back: "Retour à l'accueil",
    profile: "Profil",
    name: "Nom",
    changePhoto: "Changer la photo",
    removePhoto: "Supprimer",
    save: "Enregistrer",
    email: "Adresse e-mail",
    updateEmail: "Mettre à jour l'e-mail",
    password: "Mot de passe",
    current: "Mot de passe actuel",
    next: "Nouveau mot de passe (min. 8 caractères)",
    changePassword: "Changer le mot de passe",
    saved: "Modifications enregistrées.",
    emailSaved: "Adresse e-mail mise à jour.",
    passwordSaved: "Mot de passe modifié.",
    badImage: "Image invalide.",
    error: "Une erreur est survenue.",
    signOut: "Se déconnecter",
  },
  ar: {
    title: "إعدادات الحساب",
    back: "العودة إلى الرئيسية",
    profile: "الملف الشخصي",
    name: "الاسم",
    changePhoto: "تغيير الصورة",
    removePhoto: "حذف",
    save: "حفظ",
    email: "البريد الإلكتروني",
    updateEmail: "تحديث البريد",
    password: "كلمة المرور",
    current: "كلمة المرور الحالية",
    next: "كلمة المرور الجديدة (8 أحرف على الأقل)",
    changePassword: "تغيير كلمة المرور",
    saved: "تم حفظ التغييرات.",
    emailSaved: "تم تحديث البريد الإلكتروني.",
    passwordSaved: "تم تغيير كلمة المرور.",
    badImage: "صورة غير صالحة.",
    error: "حدث خطأ ما.",
    signOut: "تسجيل الخروج",
  },
} as const;

const getInitial = (name?: string | null) =>
  Array.from(name?.trim().split(/\s+/)[0] ?? "")[0]?.toUpperCase() ?? "?";

/** Center-crop to a square and shrink to a small JPEG data URL (~20–40 KB). */
function resizeToDataUrl(file: File, size = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      canvas
        .getContext("2d")!
        .drawImage(
          img,
          (img.width - side) / 2,
          (img.height - side) / 2,
          side,
          side,
          0,
          0,
          size,
          size
        );
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("invalid image"));
    };

    img.src = url;
  });
}

const input =
  "w-full rounded-xl border border-gray-200 bg-[#F8F8F5] px-4 py-3 text-sm outline-none focus:border-[#123B46]";
const primaryBtn =
  "rounded-xl bg-[#123B46] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1B5361] disabled:opacity-50";

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <h2 className="mb-5 text-lg font-black text-[#123B46]">{title}</h2>
      {children}
    </section>
  );
}

function Message({ msg }: { msg: Msg }) {
  if (!msg) return null;
  return (
    <p
      className={`mt-4 rounded-lg p-3 text-sm ${
        msg.type === "ok"
          ? "bg-green-50 text-green-700"
          : "bg-red-50 text-red-700"
      }`}
    >
      {msg.text}
    </p>
  );
}

export function SettingsForm({ locale, user }: Props) {
  const t = locale === "ar" ? T.ar : T.fr;
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [image, setImage] = useState<string | null>(user.image);
  const [profileMsg, setProfileMsg] = useState<Msg>(null);
  const [emailMsg, setEmailMsg] = useState<Msg>(null);
  const [passwordMsg, setPasswordMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState<"profile" | "email" | "password" | null>(
    null
  );

  async function onPickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      return setProfileMsg({ type: "err", text: t.badImage });
    }

    try {
      setImage(await resizeToDataUrl(file));
      setProfileMsg(null);
    } catch {
      setProfileMsg({ type: "err", text: t.badImage });
    }
  }

  async function onSaveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setProfileMsg(null);
    setBusy("profile");

    const name = String(new FormData(e.currentTarget).get("name")).trim();
    const { error } = await authClient.updateUser({ name, image });

    setBusy(null);
    if (error) {
      return setProfileMsg({ type: "err", text: error.message ?? t.error });
    }
    setProfileMsg({ type: "ok", text: t.saved });
    router.refresh(); // updates the header avatar
  }

  async function onChangeEmail(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEmailMsg(null);

    const newEmail = String(new FormData(e.currentTarget).get("email")).trim();
    if (newEmail === user.email) return;

    setBusy("email");
    const { error } = await authClient.changeEmail({ newEmail });
    setBusy(null);

    if (error) {
      return setEmailMsg({ type: "err", text: error.message ?? t.error });
    }
    setEmailMsg({ type: "ok", text: t.emailSaved });
    router.refresh();
  }

  async function onChangePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPasswordMsg(null);
    setBusy("password");

    const form = e.currentTarget;
    const fd = new FormData(form);

    const { error } = await authClient.changePassword({
      currentPassword: String(fd.get("currentPassword")),
      newPassword: String(fd.get("newPassword")),
      revokeOtherSessions: true,
    });

    setBusy(null);
    if (error) {
      return setPasswordMsg({ type: "err", text: error.message ?? t.error });
    }
    form.reset();
    setPasswordMsg({ type: "ok", text: t.passwordSaved });
  }

  async function onSignOut() {
    await authClient.signOut();
    router.push(`/${locale}`);
    router.refresh();
  }

  return (
    <main
      dir={locale === "ar" ? "rtl" : "ltr"}
      className="min-h-screen bg-[#F8F8F5] px-4 py-10"
    >
      <div className="mx-auto max-w-xl space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-black text-[#123B46] sm:text-3xl">
            {t.title}
          </h1>
          <Link
            href={`/${locale}`}
            className="text-sm font-semibold text-[#E85D3F] hover:underline"
          >
            {t.back}
          </Link>
        </div>

        {/* Profile */}
        <Card title={t.profile}>
          <form onSubmit={onSaveProfile} className="space-y-5">
            <div className="flex items-center gap-4">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E9A83A] text-2xl font-black text-[#123B46]">
                {image ? (
                  <img
                    src={image}
                    alt={user.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  getInitial(user.name)
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-[#123B46] hover:bg-gray-50"
                >
                  <Camera size={16} />
                  {t.changePhoto}
                </button>

                {image && (
                  <button
                    type="button"
                    onClick={() => setImage(null)}
                    className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-[#E85D3F] hover:bg-red-50"
                  >
                    <Trash2 size={16} />
                    {t.removePhoto}
                  </button>
                )}

                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={onPickImage}
                  className="hidden"
                />
              </div>
            </div>

            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-gray-600">
                {t.name}
              </span>
              <input
                name="name"
                defaultValue={user.name}
                required
                minLength={2}
                className={input}
              />
            </label>

            <button disabled={busy === "profile"} className={primaryBtn}>
              {busy === "profile" ? "…" : t.save}
            </button>
          </form>
          <Message msg={profileMsg} />
        </Card>

        {/* Email */}
        <Card title={t.email}>
          <form onSubmit={onChangeEmail} className="space-y-5">
            <input
              name="email"
              type="email"
              defaultValue={user.email}
              required
              className={input}
            />
            <button disabled={busy === "email"} className={primaryBtn}>
              {busy === "email" ? "…" : t.updateEmail}
            </button>
          </form>
          <Message msg={emailMsg} />
        </Card>

        {/* Password */}
        <Card title={t.password}>
          <form onSubmit={onChangePassword} className="space-y-4">
            <input
              name="currentPassword"
              type="password"
              placeholder={t.current}
              autoComplete="current-password"
              required
              className={input}
            />
            <input
              name="newPassword"
              type="password"
              placeholder={t.next}
              autoComplete="new-password"
              minLength={8}
              required
              className={input}
            />
            <button disabled={busy === "password"} className={primaryBtn}>
              {busy === "password" ? "…" : t.changePassword}
            </button>
          </form>
          <Message msg={passwordMsg} />
        </Card>

        <button
          onClick={onSignOut}
          className="w-full rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
        >
          {t.signOut}
        </button>
      </div>
    </main>
  );
}