import { describe, it, expect, vi } from "vitest";
import protect from "../middlewares/auth.js";

function mockRes() {
  const res: any = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

describe("protect middleware", () => {
  it("returns 401 when user is not logged in", async () => {
    const req: any = { session: { isLoggedIn: false, userId: undefined } };
    const res = mockRes();
    const next = vi.fn();

    await protect(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "You are not Logged In" });
    expect(next).not.toHaveBeenCalled();
  });

  it("calls next when user is logged in", async () => {
    const req: any = { session: { isLoggedIn: true, userId: "abc123" } };
    const res = mockRes();
    const next = vi.fn();

    await protect(req, res, next);

    expect(next).toHaveBeenCalledOnce();
    expect(res.status).not.toHaveBeenCalled();
  });
});