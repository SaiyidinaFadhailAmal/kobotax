import { describe, expect, it } from "vitest";
import { EXAMPLE_NIGERIAN_ALERTS, parseBankAlertsText } from "@/lib/alertParser";

describe("parseBankAlertsText", () => {
  it("parses realistic Nigerian SMS/email alerts including USD and NGN credits/debits", () => {
    const parsed = parseBankAlertsText(EXAMPLE_NIGERIAN_ALERTS, 1550);
    expect(parsed.length).toBe(8);

    const deel = parsed[0];
    expect(deel.bank).toBe("GTBank");
    expect(deel.direction).toBe("credit");
    expect(deel.amount).toBe(3_410_000);

    const rent = parsed.find((t) => t.narration.includes("RENT"));
    expect(rent?.direction).toBe("debit");
    expect(rent?.amount).toBe(1_800_000);

    const greyUsd = parsed.find((t) => t.originalCurrency === "USD");
    expect(greyUsd?.originalAmount).toBe(2400);
    expect(greyUsd?.amount).toBe(Math.round(2400 * 1550));
    expect(greyUsd?.direction).toBe("credit");
  });
});
