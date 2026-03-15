import { describe, it, expect, vi, beforeEach } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";
import type { ReviewContractOutput } from "../src/types/index.js";

/* ---------- mock responses (hoisted) ---------- */

const mockResponses = vi.hoisted(() => {
  const fairResponse: ReviewContractOutput = {
    red_flags: [],
    summary: "This is a fair and balanced SaaS agreement with reasonable terms for both parties.",
    risk_level: "low",
    recommendation: "This agreement is generally safe to sign. Standard commercial terms with balanced protections.",
  };

  const predatoryResponse: ReviewContractOutput = {
    red_flags: [
      {
        severity: "critical",
        clause: "you grant us a perpetual, irrevocable, worldwide, royalty-free, and non-exclusive license to use, copy, reproduce, process, adapt, modify, publish, transmit, display, distribute, and create derivative works of such content in any and all media or distribution methods now known or later developed, for any purpose whatsoever",
        section: "1.1",
        issue: "Perpetual irrevocable license grant with unlimited scope",
        plain_english: "You permanently give away rights to anything you upload. They can use your content forever, for any purpose, and you can never take this back.",
      },
      {
        severity: "critical",
        clause: "Any ideas, suggestions, feedback, or recommendations you provide regarding the Service shall become our exclusive property. You hereby assign all right, title, and interest in any such intellectual property to us",
        section: "2.1",
        issue: "Overly broad IP assignment clause",
        plain_english: "Any idea you share with them becomes their property. This goes far beyond normal feedback provisions.",
      },
      {
        severity: "high",
        clause: "You must cancel at least sixty (60) days before the end of the current billing period. Cancellation requests are only accepted via certified mail to our registered office.",
        section: "3.1",
        issue: "Auto-renewal trap with unreasonable cancellation requirements",
        plain_english: "You must cancel 60 days early AND send a physical certified letter. This is designed to make cancellation nearly impossible.",
      },
      {
        severity: "critical",
        clause: "We reserve the right to modify these Terms at any time, for any reason, without prior notice.",
        section: "4.1",
        issue: "Unilateral modification rights with no notice",
        plain_english: "They can change any rule at any time without telling you. You could be bound by terms you never agreed to.",
      },
      {
        severity: "critical",
        clause: "You grant us an unrestricted right to collect, analyze, share, sell, and monetize any data generated through your use of the Service, including but not limited to personal data, usage patterns, and content data. This right survives termination of your account.",
        section: "5.1",
        issue: "Unrestricted data ownership and monetization rights that survive termination",
        plain_english: "They can sell your personal data and any content data even after you close your account. There are no limits on what they can do with your data.",
      },
      {
        severity: "high",
        clause: "IN NO EVENT SHALL THE COMPANY BE LIABLE FOR ANY DAMAGES WHATSOEVER",
        section: "6.1",
        issue: "Complete liability waiver with asymmetric indemnification",
        plain_english: "They accept zero liability for anything that goes wrong, but you must pay for all their legal costs if any issue arises.",
      },
    ],
    summary: "This is a highly predatory Terms of Service with multiple critical red flags including perpetual content licensing, IP grabs, impossible cancellation, unilateral modifications, and unrestricted data monetization.",
    risk_level: "high",
    recommendation: "Do NOT sign or accept these terms. Nearly every section contains language designed to exploit the user. Seek significant revisions or find an alternative service.",
  };

  const ndaResponse: ReviewContractOutput = {
    red_flags: [
      {
        severity: "critical",
        clause: "the Receiving Party shall not, directly or indirectly, engage in, own, manage, operate, control, be employed by, consult for, or participate in any business that competes with the Disclosing Party's business within a 100-mile radius of any of the Disclosing Party's offices",
        section: "4.1",
        issue: "Hidden non-compete clause in an NDA",
        plain_english: "This NDA secretly prevents you from working for or starting any competing business within 100 miles of their offices for 2 years. This is extremely unusual for an NDA and could severely limit your career.",
      },
      {
        severity: "high",
        clause: "The Receiving Party further agrees not to solicit, recruit, or hire any employees or contractors of the Disclosing Party for a period of twenty-four (24) months following termination.",
        section: "4.2",
        issue: "Non-solicitation clause hidden in an NDA",
        plain_english: "You cannot hire anyone who works for them for 2 years after this NDA ends. This is a business restriction disguised as confidentiality protection.",
      },
    ],
    summary: "This NDA contains a hidden non-compete clause and non-solicitation provision in Section 4, disguised under 'Protective Covenants'. These restrictions go far beyond standard confidentiality obligations.",
    risk_level: "high",
    recommendation: "Remove Section 4 entirely or renegotiate. A standard NDA should only contain confidentiality obligations. The non-compete and non-solicitation clauses are inappropriate for this type of agreement.",
  };

  return { fairResponse, predatoryResponse, ndaResponse };
});

/* ---------- mock Anthropic SDK ---------- */

let currentMockResponse: ReviewContractOutput;

vi.mock("@anthropic-ai/sdk", () => {
  return {
    default: class MockAnthropic {
      messages = {
        create: vi.fn(async () => ({
          content: [{ type: "text", text: JSON.stringify(currentMockResponse) }],
        })),
      };
    },
  };
});

/* ---------- import handler after mock is set up ---------- */

const { handleReviewContract } = await import("../src/tools/review-contract.js");

/* ---------- helpers ---------- */

function loadFixture(name: string): string {
  return readFileSync(join(import.meta.dirname, "fixtures", name), "utf-8");
}

/* ---------- tests ---------- */

describe("review_contract", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fair SaaS agreement returns low risk with few/no red flags", async () => {
    currentMockResponse = mockResponses.fairResponse;
    const text = loadFixture("fair_saas_agreement.txt");
    const result = await handleReviewContract({ text, contract_type: "SaaS" });

    expect(result.risk_level).toBe("low");
    expect(result.red_flags.length).toBeLessThanOrEqual(2);
    expect(result.summary).toBeTruthy();
    expect(result.recommendation).toBeTruthy();
  });

  it("predatory ToS returns high risk with multiple critical red flags", async () => {
    currentMockResponse = mockResponses.predatoryResponse;
    const text = loadFixture("predatory_tos.txt");
    const result = await handleReviewContract({ text, contract_type: "Terms of Service" });

    expect(result.risk_level).toBe("high");
    expect(result.red_flags.length).toBeGreaterThanOrEqual(3);

    const criticalFlags = result.red_flags.filter((f) => f.severity === "critical");
    expect(criticalFlags.length).toBeGreaterThanOrEqual(2);
  });

  it("hidden non-compete NDA flags the non-compete clause", async () => {
    currentMockResponse = mockResponses.ndaResponse;
    const text = loadFixture("hidden_noncompete_nda.txt");
    const result = await handleReviewContract({ text, contract_type: "NDA" });

    expect(result.risk_level).toBe("high");

    const nonCompeteFlag = result.red_flags.find(
      (f) => f.issue.toLowerCase().includes("non-compete") || f.plain_english.toLowerCase().includes("non-compete"),
    );
    expect(nonCompeteFlag).toBeDefined();
    expect(nonCompeteFlag!.severity).toBe("critical");
  });

  it("validates output schema structure", async () => {
    currentMockResponse = mockResponses.predatoryResponse;
    const text = loadFixture("predatory_tos.txt");
    const result = await handleReviewContract({ text });

    // Top-level keys
    expect(result).toHaveProperty("red_flags");
    expect(result).toHaveProperty("summary");
    expect(result).toHaveProperty("risk_level");
    expect(result).toHaveProperty("recommendation");

    // risk_level enum
    expect(["high", "medium", "low"]).toContain(result.risk_level);

    // red_flags structure
    expect(Array.isArray(result.red_flags)).toBe(true);
    for (const flag of result.red_flags) {
      expect(flag).toHaveProperty("severity");
      expect(flag).toHaveProperty("clause");
      expect(flag).toHaveProperty("section");
      expect(flag).toHaveProperty("issue");
      expect(flag).toHaveProperty("plain_english");
      expect(["critical", "high", "medium", "low"]).toContain(flag.severity);
      expect(typeof flag.clause).toBe("string");
      expect(typeof flag.issue).toBe("string");
      expect(typeof flag.plain_english).toBe("string");
      expect(flag.section === null || typeof flag.section === "string").toBe(true);
    }
  });
});
