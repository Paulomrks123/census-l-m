import { describe, expect, it } from "vitest";
import { validateRecoveryPassword } from "./password-recovery";
describe("nova senha", () => {
  it("exige pelo menos oito caracteres", () => {
    expect(validateRecoveryPassword("1234567", "1234567")).toBe("A nova senha deve ter pelo menos 8 caracteres.");
    expect(validateRecoveryPassword("12345678", "12345678")).toBeNull();
  });
  it("exige confirmação igual à nova senha", () => {
    expect(validateRecoveryPassword("12345678", "87654321")).toBe("As senhas não conferem.");
  });
});
