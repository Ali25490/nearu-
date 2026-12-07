import { NextResponse } from "next/server";
export async function GET() {
  return NextResponse.json({ status: "ok", service: "NearU API", storage: "local-browser", aiConfigured: !!process.env.AI_API_KEY });
}
