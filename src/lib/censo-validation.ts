export type AnimalDraft = { nome?: string | undefined; especie?: string | undefined };

export function normalizePhone(value: string): string {
  return value.replace(/\D/g, "");
}

export function isValidBrazilianPhone(value: string): boolean {
  const digits = normalizePhone(value);
  return digits.length === 10 || digits.length === 11;
}

export function validateAnimalBatch(animals: readonly AnimalDraft[]): string | null {
  if (animals.length < 1 || animals.length > 30) {
    return "Cadastre de 1 a 30 animais.";
  }

  for (const animal of animals) {
    if (!animal.nome?.trim()) return "Todo animal precisa de nome.";
    if (!["cao", "gato", "outro"].includes(animal.especie ?? "")) {
      return "Espécie inválida.";
    }
  }

  return null;
}
