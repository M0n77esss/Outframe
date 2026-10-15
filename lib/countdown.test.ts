import { describe, expect, it } from "vitest";
import { formatDropDate, getTimeParts, pad2 } from "./countdown";

const target = new Date("2026-11-27T00:00:00-05:00").getTime();

describe("getTimeParts", () => {
  it("descompone días, horas, minutos y segundos", () => {
    const now = target - (2 * 86_400 + 3 * 3_600 + 4 * 60 + 5) * 1000;
    expect(getTimeParts(target, now)).toEqual({
      days: 2,
      hours: 3,
      minutes: 4,
      seconds: 5,
      done: false,
    });
  });

  it("nunca devuelve números negativos y marca done al llegar", () => {
    expect(getTimeParts(target, target + 10_000)).toEqual({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      done: true,
    });
  });
});

describe("formatDropDate", () => {
  it("usa la hora de Colombia aunque el servidor esté en otra zona", () => {
    expect(formatDropDate("2026-11-27T00:00:00-05:00")).toMatch(/27 de noviembre/);
    expect(formatDropDate("2026-11-27T05:00:00Z")).toMatch(/27 de noviembre/);
  });
});

describe("pad2", () => {
  it("rellena con cero", () => {
    expect(pad2(7)).toBe("07");
    expect(pad2(12)).toBe("12");
  });
});
