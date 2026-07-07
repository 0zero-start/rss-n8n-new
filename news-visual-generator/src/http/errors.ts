import { NextResponse } from "next/server";

export function apiError(code: string, status: number, message = code) {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        requestId: crypto.randomUUID()
      }
    },
    { status }
  );
}
