import { describe, expect, it } from "vitest";
import { adjustOffer, canTransition, haversineKm } from "./domain";

describe("ride state transitions", () => {
  it("allows the normal ride lifecycle", () => {
    expect(canTransition("searching", "driver_en_route")).toBe(true);
    expect(canTransition("driver_en_route", "driver_arrived")).toBe(true);
    expect(canTransition("driver_arrived", "in_progress")).toBe(true);
    expect(canTransition("in_progress", "completed")).toBe(true);
  });

  it("rejects invalid transitions and terminal-state changes", () => {
    expect(canTransition("searching", "completed")).toBe(false);
    expect(canTransition("completed", "cancelled")).toBe(false);
    expect(canTransition("cancelled", "searching")).toBe(false);
  });
});

describe("fare and distance helpers", () => {
  it("rounds offers and does not allow a negative fare", () => {
    expect(adjustOffer(100, 10)).toBe(110);
    expect(adjustOffer(100, -20)).toBe(80);
    expect(adjustOffer(5, -20)).toBe(0);
    expect(adjustOffer(10.4, 0)).toBe(10);
  });

  it("returns zero distance for identical coordinates", () => {
    expect(haversineKm({ latitude: 30, longitude: 31 }, { latitude: 30, longitude: 31 })).toBe(0);
  });

  it("calculates an approximate distance between Cairo and Giza", () => {
    const km = haversineKm({ latitude: 30.0444, longitude: 31.2357 }, { latitude: 29.987, longitude: 31.2118 });
    expect(km).toBeGreaterThan(6);
    expect(km).toBeLessThan(7);
  });
});
