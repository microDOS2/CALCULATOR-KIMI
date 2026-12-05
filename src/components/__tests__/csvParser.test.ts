import { describe, expect, it } from "vitest";
import { detectDelimiter, splitLine } from "@/lib/csvParser";

describe("CSV delimiter detection", () => {
  it("detects comma delimiter", () => {
    expect(detectDelimiter("name,mgPerUnit,costPerMg")).toBe(",");
  });

  it("detects tab delimiter", () => {
    expect(detectDelimiter("name\tmgPerUnit\tcostPerMg")).toBe("\t");
  });

  it("detects semicolon delimiter", () => {
    expect(detectDelimiter("name;mgPerUnit;costPerMg")).toBe(";");
  });

  it("ignores delimiters inside quoted fields", () => {
    expect(detectDelimiter('name,"cost, per mg",qty')).toBe(",");
  });

  it("defaults to comma when no delimiter is found", () => {
    expect(detectDelimiter("name")).toBe(",");
  });
});

describe("CSV splitLine", () => {
  it("splits by comma", () => {
    expect(splitLine("a,b,c", ",")).toEqual(["a", "b", "c"]);
  });

  it("splits by tab", () => {
    expect(splitLine("a\tb\tc", "\t")).toEqual(["a", "b", "c"]);
  });

  it("splits by semicolon", () => {
    expect(splitLine("a;b;c", ";")).toEqual(["a", "b", "c"]);
  });

  it("handles quoted fields with embedded commas", () => {
    expect(splitLine('"a, b",c', ",")).toEqual(["a, b", "c"]);
  });

  it("handles escaped quotes inside quoted fields", () => {
    expect(splitLine('"say ""hello""",x', ",")).toEqual(['say "hello"', "x"]);
  });

  it("handles empty cells", () => {
    expect(splitLine("a,,c", ",")).toEqual(["a", "", "c"]);
  });
});
