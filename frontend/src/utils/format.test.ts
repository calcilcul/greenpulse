import { afterEach, describe, expect, it, vi } from "vitest";
import {
  computeVpdFromInputs,
  formatConfidence,
  formatDate,
  formatRelativeTime,
  getInitials,
} from "./format";

describe("format utilities", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  describe("computeVpdFromInputs", () => {
    it("classifies Low, Optimal, and High evaporation zones accurately", () => {
      const low = computeVpdFromInputs(20, 90);
      expect(low.status).toBe("Low");
      expect(low.kpa).toBeLessThan(0.4);

      const optimal = computeVpdFromInputs(24, 65);
      expect(optimal.status).toBe("Optimal");
      expect(optimal.kpa).toBeGreaterThanOrEqual(0.4);
      expect(optimal.kpa).toBeLessThanOrEqual(1.2);

      const high = computeVpdFromInputs(34, 35);
      expect(high.status).toBe("High");
      expect(high.kpa).toBeGreaterThan(1.2);
    });

    it("clamps relative humidity outside 0-100%", () => {
      const over = computeVpdFromInputs(25, 130);
      expect(over.kpa).toBe(0);
      expect(over.status).toBe("Low");

      const under = computeVpdFromInputs(25, -20);
      const zero = computeVpdFromInputs(25, 0);
      expect(under.kpa).toBe(zero.kpa);
    });
  });

  describe("formatConfidence", () => {
    it("formats finite probabilities as percentages and guards invalid values", () => {
      expect(formatConfidence(0.9984)).toBe("99.8%");
      expect(formatConfidence(0)).toBe("0.0%");
      expect(formatConfidence(null)).toBe("—");
      expect(formatConfidence(undefined)).toBe("—");
      expect(formatConfidence(Number.NaN)).toBe("—");
    });
  });

  describe("getInitials", () => {
    it("extracts uppercase initials for common name shapes", () => {
      expect(getInitials("Alex Rivera")).toBe("AR");
      expect(getInitials("Greenpulse")).toBe("GR");
      expect(getInitials("   ")).toBe("GP");
      expect(getInitials("Ana Maria Silva")).toBe("AS");
    });
  });

  describe("formatDate", () => {
    it("formats ISO dates and handles empty input", () => {
      expect(formatDate(null)).toBe("—");
      expect(formatDate(undefined)).toBe("—");
      expect(formatDate("2026-08-14")).toContain("2026");
      expect(formatDate("2026-08-14")).toContain("August");
    });
  });

  describe("formatRelativeTime", () => {
    it("returns relative elapsed labels", () => {
      vi.useFakeTimers();
      const now = new Date("2026-12-30T12:00:00Z");
      vi.setSystemTime(now);

      expect(formatRelativeTime(null)).toBe("Never");
      expect(formatRelativeTime(new Date(now.getTime() - 10_000).toISOString())).toBe("Just now");
      expect(formatRelativeTime(new Date(now.getTime() - 5 * 60_000).toISOString())).toBe("5m ago");
      expect(formatRelativeTime(new Date(now.getTime() - 3 * 3600_000).toISOString())).toBe("3h ago");
    });
  });
});
