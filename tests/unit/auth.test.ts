import { describe, expect, it } from "vitest";
import { authMessage, GENERIC_ERROR } from "@/lib/auth/errors";
import {
  fieldErrors,
  resetPasswordSchema,
  safeNext,
  signInSchema,
  signUpSchema,
} from "@/lib/auth/validation";

describe("safeNext", () => {
  it("keeps paths on this site", () => {
    expect(safeNext("/dashboard/abc/edit")).toBe("/dashboard/abc/edit");
    expect(safeNext("/dashboard?tab=guests")).toBe("/dashboard?tab=guests");
  });

  it("refuses anything that could leave the site", () => {
    expect(safeNext("https://evil.example")).toBe("/dashboard");
    expect(safeNext("//evil.example")).toBe("/dashboard");
    expect(safeNext("/\\evil.example")).toBe("/dashboard");
    expect(safeNext("javascript:alert(1)")).toBe("/dashboard");
    expect(safeNext("/ok\r\nSet-Cookie: x=1")).toBe("/dashboard");
    expect(safeNext(undefined)).toBe("/dashboard");
    expect(safeNext(["/a"])).toBe("/dashboard");
  });

  it("never loops back into the sign-in pages", () => {
    expect(safeNext("/signin")).toBe("/dashboard");
    expect(safeNext("/signup?next=/x")).toBe("/dashboard");
    expect(safeNext("/auth/callback")).toBe("/dashboard");
    expect(safeNext("/signing-off")).toBe("/signing-off");
  });
});

describe("sign-up rules", () => {
  const valid = { fullName: "Ada Obi", email: "  Ada@Example.COM ", password: "wedding2027" };

  it("accepts a good sign-up and normalises the email", () => {
    const r = signUpSchema.safeParse(valid);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.email).toBe("ada@example.com");
  });

  it("matches the Supabase password rules: 8+ characters, letters and digits", () => {
    const errors = (password: string) => {
      const r = signUpSchema.safeParse({ ...valid, password });
      return r.success ? {} : fieldErrors<"password">(r.error);
    };
    expect(errors("short1").password).toMatch(/at least 8/);
    expect(errors("onlyletters").password).toMatch(/letters and numbers/);
    expect(errors("1234567890").password).toMatch(/letters and numbers/);
    expect(errors("letters123").password).toBeUndefined();
  });

  it("reports one message per field", () => {
    const r = signUpSchema.safeParse({ fullName: "", email: "nope", password: "" });
    expect(r.success).toBe(false);
    if (!r.success) {
      const e = fieldErrors<"fullName" | "email" | "password">(r.error);
      expect(e.fullName).toBe("Enter your name");
      expect(e.email).toBe("Enter a valid email address");
      expect(e.password).toBeDefined();
    }
  });

  it("does not apply the new-password rules when signing in", () => {
    expect(signInSchema.safeParse({ email: "a@b.co", password: "old" }).success).toBe(true);
  });

  it("checks the two new passwords match", () => {
    const r = resetPasswordSchema.safeParse({ password: "wedding2027", confirm: "wedding2028" });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors<"confirm">(r.error).confirm).toMatch(/do not match/);
  });
});

describe("auth error copy", () => {
  it("translates known Supabase errors and hides unknown ones", () => {
    expect(authMessage({ code: "invalid_credentials" })).toMatch(/don't match/);
    expect(authMessage({ code: "email_not_confirmed" })).toMatch(/verify your email/);
    const original = console.error;
    console.error = () => {};
    expect(authMessage({ code: "something_new", message: "internal detail" })).toBe(GENERIC_ERROR);
    console.error = original;
  });
});
