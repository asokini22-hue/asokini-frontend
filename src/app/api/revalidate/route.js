import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

export async function POST(req) {
  const secret = req.headers.get("x-revalidate-secret");

  if (!secret || secret !== process.env.REVALIDATE_SECRET) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const { tags = [] } = await req.json();

    if (Array.isArray(tags)) {
      tags.forEach((tag) => {
        revalidateTag(tag);
      });
    }

    return NextResponse.json({ ok: true, revalidated: tags });
  } catch (error) {
    return NextResponse.json({ ok: false, message: "Invalid payload" }, { status: 400 });
  }
}
