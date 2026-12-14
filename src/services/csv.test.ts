import { describe, expect, it } from "vitest";
import { escapeCsv } from "./csv";

describe("spreadsheet CSV cells", () => {
  it.each(["=1+1", "+1+1", "-1+1", "@SUM(A1)", "  =1+1", "\t=1+1", "\r=1+1", "\n=1+1", "\uFEFF=1+1"])("exports %j as text", (value) => {
    expect(escapeCsv(value).replace(/^"/, "").startsWith("'")).toBe(true);
  });

  it.each(["Ordinary prompt", "2 + 2", "C++", "user@example.test", "Crème brûlée 🧠"])("preserves %j", (value) => {
    expect(escapeCsv(value)).toBe(value);
  });

  it("quotes delimiters and doubles literal quotes", () => {
    expect(escapeCsv('A "quote", followed by\rreturn')).toBe('"A ""quote"", followed by\rreturn"');
    expect(escapeCsv(42)).toBe("42");
  });
});
