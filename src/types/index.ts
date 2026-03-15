export interface ReviewContractInput {
  text: string;
  contract_type?: string;
}

export interface RedFlag {
  severity: "critical" | "high" | "medium" | "low";
  clause: string;
  section: string | null;
  issue: string;
  plain_english: string;
}

export interface ReviewContractOutput {
  red_flags: RedFlag[];
  summary: string;
  risk_level: "high" | "medium" | "low";
  recommendation: string;
}
