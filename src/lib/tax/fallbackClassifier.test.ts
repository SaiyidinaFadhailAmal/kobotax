import { describe, expect, it } from "vitest";
import { SAMPLE_PERSONAS } from "@/lib/fixtures/samplePersonas";
import { classifyStatementFallback } from "./fallbackClassifier";

describe("Nigerian Bank Statement Fallback Classifier", () => {
  it("classifies 100% of all 3 Nigerian demo personas accurately without an API key", () => {
    for (const persona of SAMPLE_PERSONAS) {
      const audited = classifyStatementFallback(persona.transactions);
      expect(audited).toHaveLength(persona.transactions.length);

      for (const tx of audited) {
        if (tx.expectedCategory) {
          expect(
            tx.category,
            `Mismatch for ${persona.id} / ${tx.id} (${tx.narration})`
          ).toBe(tx.expectedCategory);
        }
        expect(tx.confidence).toBeGreaterThanOrEqual(0.7);
        expect(tx.reason.length).toBeGreaterThan(5);
      }
    }
  });
});
