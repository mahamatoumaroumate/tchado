import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";

import { prisma } from "@/lib/prisma";
import { EditForm } from "./EditForm";

type Params = Promise<{ id: string }>;

export default function EditCustomerPage(props: { params: Params }) {
  return (
    <Suspense fallback={<p className="p-6">Loading…</p>}>
      <EditContent params={props.params} />
    </Suspense>
  );
}

async function EditContent({ params }: { params: Params }) {
  await connection();
  const { id } = await params;

  const user = await prisma.user.findFirst({
    where: { id, role: "BUYER" },
    select: { id: true, name: true, email: true, image: true, emailVerified: true },
  });
  if (!user) notFound();

  return (
    <div className="space-y-6 p-6">
      <h1 className="text-2xl font-semibold">Edit customer</h1>
      <EditForm {...user} />
    </div>
  );
}
