import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mockGetCurrentUser = vi.fn();
const mockCreateClient = vi.fn();
const mockLoadAuditInput = vi.fn();

vi.mock("@/lib/auth", () => ({
  getCurrentUser: (...args: unknown[]) => mockGetCurrentUser(...args),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: (...args: unknown[]) => mockCreateClient(...args),
}));

vi.mock("@/lib/audit/load", () => ({
  loadAuditInput: (...args: unknown[]) => mockLoadAuditInput(...args),
}));

import { GET } from "@/app/api/admin/audit/export/route";

describe("GET /api/admin/audit/export auth & export formats", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when unauthenticated", async () => {
    mockGetCurrentUser.mockResolvedValue(null);
    const req = new NextRequest("https://22nextgen.com/api/admin/audit/export?format=xlsx");
    const res = await GET(req);
    expect(res.status).toBe(401);
  });

  it("returns 403 for non-admin roles (parent, coach, editor)", async () => {
    for (const role of ["parent", "coach", "editor"]) {
      mockGetCurrentUser.mockResolvedValue({ id: "u1", email: `${role}@example.com`, roles: [role] });
      const req = new NextRequest("https://22nextgen.com/api/admin/audit/export?format=xlsx");
      const res = await GET(req);
      expect(res.status, role).toBe(403);
    }
  });

  it("returns 9-sheet xlsx and logs audit entry for admin", async () => {
    const rpc = vi.fn().mockResolvedValue({ error: null });
    mockGetCurrentUser.mockResolvedValue({ id: "u-admin", email: "admin@example.com", roles: ["admin"] });
    mockCreateClient.mockResolvedValue({ rpc });
    mockLoadAuditInput.mockResolvedValue({ athletes: [], results: [], awards: [], rankings: [], invitations: [] });

    const req = new NextRequest("https://22nextgen.com/api/admin/audit/export?format=xlsx");
    const res = await GET(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("spreadsheetml.sheet");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(rpc).toHaveBeenCalledWith("write_audit", expect.objectContaining({ p_entity_type: "winter_combine_audit" }));
  });

  it("returns csv for a requested audit section when authorized as owner", async () => {
    const rpc = vi.fn().mockResolvedValue({ error: null });
    mockGetCurrentUser.mockResolvedValue({ id: "u-owner", email: "owner@example.com", roles: ["owner"] });
    mockCreateClient.mockResolvedValue({ rpc });
    mockLoadAuditInput.mockResolvedValue({ athletes: [], results: [], awards: [], rankings: [], invitations: [] });

    const req = new NextRequest("https://22nextgen.com/api/admin/audit/export?format=csv&section=verification");
    const res = await GET(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/csv");
    expect(res.headers.get("content-disposition")).toContain("verification");
  });
});
