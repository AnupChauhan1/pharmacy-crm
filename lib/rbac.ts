import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, SessionUser } from "./auth";

export const ROLE_RANK: Record<SessionUser["role"], number> = {
  EMPLOYEE: 0,
  MANAGER: 1,
  OWNER: 2,
};

export function hasRole(user: SessionUser, minRole: SessionUser["role"]) {
  return ROLE_RANK[user.role] >= ROLE_RANK[minRole];
}

// For Route Handlers: returns user or a 401/403 response
export async function requireRole(
  minRole: SessionUser["role"] = "EMPLOYEE"
): Promise<{ user: SessionUser } | { error: NextResponse }> {
  const user = await getSessionUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (!hasRole(user, minRole)) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { user };
}

export function forbidden() {
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}
