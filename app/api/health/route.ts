import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json({
    ok: true,
    supabaseConfigured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY),
    resendConfigured: Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL),
    anthropicConfigured: Boolean(process.env.ANTHROPIC_API_KEY)
  });
}
