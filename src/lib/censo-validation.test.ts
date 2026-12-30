import { describe, expect, it } from "vitest";
import { isValidBrazilianPhone, normalizePhone, validateAnimalBatch } from "./censo-validation";

describe("validação do censo", () => {
  it("normaliza telefone removendo caracteres não numéricos", () => {
    expect(normalizePhone("(61) 99999-0000")).toBe("61999990000");
  });

  it("aceita telefone brasileiro com DDD e 8 ou 9 dígitos", () => {
    expect(isValidBrazilianPhone("(61) 3333-0000")).toBe(true);
    expect(isValidBrazilianPhone("(61) 99999-0000")).toBe(true);
    expect(isValidBrazilianPhone("9999-0000")).toBe(false);
  });

  it("exige de um a trinta animais", () => {
    expect(validateAnimalBatch([])).toBe("Cadastre de 1 a 30 animais.");
    expect(validateAnimalBatch(Array.from({ length: 31 }, () => ({ nome: "Bidu", especie: "cao" })))).toBe(
      "Cadastre de 1 a 30 animais.",
    );
  });

  it("exige nome e espécie reconhecida para cada animal", () => {
    expect(validateAnimalBatch([{ nome: "Bidu", especie: "cao" }])).toBeNull();
    expect(validateAnimalBatch([{ nome: " ", especie: "cao" }])).toBe("Todo animal precisa de nome.");
    expect(validateAnimalBatch([{ nome: "Bidu", especie: "coelho" }])).toBe("Espécie inválida.");
  });
});
