import { describe, expect, it } from "vitest";
import { calculateDistanceKm, estimateFare, isValidCounterOffer, nextRideStatus } from "../lib/ride-domain";

describe("ride domain", () => {
  it("estimates higher fares for longer routes and supports every vehicle", () => {
    expect(estimateFare(8, "car")).toBeGreaterThan(estimateFare(2, "car"));
    expect(estimateFare(0, "tuktuk")).toBeGreaterThanOrEqual(10);
    expect(estimateFare(Number.NaN, "microbus")).toBeGreaterThanOrEqual(10);
    expect(estimateFare(5, "motorcycle") % 5).toBe(0);
  });

  it("calculates distance in kilometres between known points", () => {
    const km = calculateDistanceKm({ lat: 30.0444, lon: 31.2357 }, { lat: 30.0626, lon: 31.2497 });
    expect(km).toBeGreaterThan(2);
    expect(km).toBeLessThan(3);
  });

  it("validates counter-offers and advances trip stages without moving terminal states", () => {
    expect(isValidCounterOffer(110, 90)).toBe(true);
    expect(isValidCounterOffer(0, 90)).toBe(false);
    expect(nextRideStatus("driver_on_way")).toBe("arrived");
    expect(nextRideStatus("in_progress")).toBe("completed");
    expect(nextRideStatus("completed")).toBe("completed");
    expect(nextRideStatus("searching")).toBe("searching");
  });
});
