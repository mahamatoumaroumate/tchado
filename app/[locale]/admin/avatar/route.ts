import { NextResponse, type NextRequest } from "next/server";
import { headers } from "next/headers";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { auth } from "@/lib/auth";

// Avatars are stored on local disk in <project>/uploads/avatars (NOT in /public,
// because `next start` does not serve files added to /public after the build).
// To use S3 / Cloudinary / UploadThing instead, replace the fs calls below.
const DIR = path.join(process.cwd(), "uploads", "avatars");
const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;
const MIME = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;
const FILE_RE = /^[A-Za-z0-9_-]+\.(jpg|png|webp)$/;
const MAX_BYTES = 1024 * 1024; // 1 MB (the client resizes to 256x256 first)

async function getAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.role !== "ADMIN") return null;
  return session.user;
}

/** Serve an avatar file. */
export async function GET(req: NextRequest) {
  const file = req.nextUrl.searchParams.get("file") ?? "";
  if (!FILE_RE.test(file)) return new NextResponse("Not found", { status: 404 });

  try {
    const buf = await readFile(path.join(DIR, file));
    const ext = file.split(".").pop() as keyof typeof MIME;
    return new NextResponse(buf, {
      headers: {
        "Content-Type": MIME[ext],
        // filenames contain a timestamp, so each upload gets a new URL
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}

/** Upload a new avatar. Returns { url }. */
export async function POST(req: NextRequest) {
  const user = await getAdmin();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided." }, { status: 400 });
  }

  const ext = EXT[file.type as keyof typeof EXT];
  if (!ext) {
    return NextResponse.json(
      { error: "Only JPEG, PNG or WebP images are allowed." },
      { status: 400 }
    );
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Image is too large (max 1 MB)." }, { status: 400 });
  }

  const safeId = user.id.replace(/[^A-Za-z0-9_-]/g, "");
  const name = `${safeId}-${Date.now()}.${ext}`;

  await mkdir(DIR, { recursive: true });
  await writeFile(path.join(DIR, name), Buffer.from(await file.arrayBuffer()));

  return NextResponse.json({ url: `/api/admin/avatar?file=${name}` });
}

/** Delete one of the current admin's own avatar files. */
export async function DELETE(req: NextRequest) {
  const user = await getAdmin();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const file = req.nextUrl.searchParams.get("file") ?? "";
  const safeId = user.id.replace(/[^A-Za-z0-9_-]/g, "");
  if (!FILE_RE.test(file) || !file.startsWith(`${safeId}-`)) {
    return NextResponse.json({ error: "Invalid file." }, { status: 400 });
  }

  try {
    await unlink(path.join(DIR, file));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
  }
  return NextResponse.json({ ok: true });
}