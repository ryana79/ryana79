import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { isEmailOtpType, recoveryErrorRedirect, resolveCallbackNext } from "@/lib/auth-recovery";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const target = resolveCallbackNext(searchParams);

  if (!isSupabaseConfigured() || searchParams.get("error") || searchParams.get("error_code")) {
    return NextResponse.redirect(new URL(recoveryErrorRedirect(target), request.nextUrl.origin));
  }

  const code = searchParams.get("code");
  const flowId = searchParams.get("sb_flow_id");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code, flowId ? { flowId } : undefined);
    if (!error) return NextResponse.redirect(new URL(target, request.nextUrl.origin));
    return NextResponse.redirect(new URL(recoveryErrorRedirect(target), request.nextUrl.origin));
  }

  if (tokenHash && isEmailOtpType(type)) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) return NextResponse.redirect(new URL(target, request.nextUrl.origin));
    return NextResponse.redirect(new URL(recoveryErrorRedirect(target), request.nextUrl.origin));
  }

  return NextResponse.redirect(new URL(recoveryErrorRedirect(target), request.nextUrl.origin));
}
