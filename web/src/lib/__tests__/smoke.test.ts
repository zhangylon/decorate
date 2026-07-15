import { describe, expect, it } from "vitest";
import { z } from "zod";

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().optional(),
});

describe("auth smoke flow (validation)", () => {
  it("accepts valid registration payload", () => {
    const result = registerSchema.safeParse({
      email: "owner@example.com",
      password: "password123",
      name: "Owner",
    });
    expect(result.success).toBe(true);
  });

  it("rejects short password", () => {
    const result = registerSchema.safeParse({
      email: "owner@example.com",
      password: "short",
    });
    expect(result.success).toBe(false);
  });
});

describe("expense quick entry payload", () => {
  const expenseSchema = z.object({
    budgetCategoryId: z.string(),
    amount: z.number().positive(),
  });

  it("validates minimal expense", () => {
    const result = expenseSchema.safeParse({
      budgetCategoryId: "cat_1",
      amount: 3200,
    });
    expect(result.success).toBe(true);
  });
});
