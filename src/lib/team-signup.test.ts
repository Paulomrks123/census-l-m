import { describe, expect, it } from "vitest";
import { teamSignupOptions } from "./team-signup";

describe("cadastro da equipe", () => {
  it("cria conta sem solicitar papel administrativo, inclusive para o e-mail do administrador geral", () => {
    expect(teamSignupOptions(" Iasyst.Site@gmail.com ", "senha-de-teste", "https://example.com/admin")).toEqual({
      email: "iasyst.site@gmail.com",
      password: "senha-de-teste",
      options: { emailRedirectTo: "https://example.com/admin" },
    });
  });
});
