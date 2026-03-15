import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT } from "../prompt/system.js";
import type { ReviewContractInput, ReviewContractOutput } from "../types/index.js";

const client = new Anthropic();

function formatInput(input: ReviewContractInput): string {
  let prompt = `Review the following contract text for red flags:\n\n${input.text}`;
  if (input.contract_type) {
    prompt += `\n\nContract type: ${input.contract_type}`;
  }
  return prompt;
}

function parseOutput(raw: string): ReviewContractOutput {
  const cleaned = raw.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
  return JSON.parse(cleaned) as ReviewContractOutput;
}

export async function handleReviewContract(input: ReviewContractInput): Promise<ReviewContractOutput> {
  const msg = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: formatInput(input) }],
  });

  const raw = msg.content[0].type === "text" ? msg.content[0].text : "";
  return parseOutput(raw);
}
