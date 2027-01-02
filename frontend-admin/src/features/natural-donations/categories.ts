import type { Translator } from "@/i18n";

const categoryTranslationKeys: Record<string, string> = {
  alimentaire: "food",
  couvertures: "blankets",
  fournitures_scolaires: "schoolSupplies",
  huile: "oil",
  jouets: "toys",
  medicaments: "medicine",
  meubles: "furniture",
  nourriture: "food",
  produits_d_hygiene: "hygieneProducts",
  riz: "rice",
  vetements: "clothing",
  vetements_et_chaussures: "clothingAndShoes",
};

function normalizeCategoryValue(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .trim()
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "_")
    .replace(/^_+|_+$/g, "");
}

export function translateCategoryName(
  value: string,
  t: Translator,
): string {
  const key = categoryTranslationKeys[normalizeCategoryValue(value)];
  return key ? t(`categoryNames.${key}`) : value;
}
