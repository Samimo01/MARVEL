import ar from "@/messages/ar.json";
import en from "@/messages/en.json";
import fr from "@/messages/fr.json";

function messagePaths(messages: object, prefix = ""): string[] {
  return Object.entries(messages).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === "object" && value !== null
      ? messagePaths(value, path)
      : [path];
  });
}

describe("locale message schemas", () => {
  it("keeps French, English, and Arabic message keys in sync", () => {
    const frenchPaths = messagePaths(fr).sort();

    expect(messagePaths(en).sort()).toEqual(frenchPaths);
    expect(messagePaths(ar).sort()).toEqual(frenchPaths);
  });
});
