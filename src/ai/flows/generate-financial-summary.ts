// This file is machine-generated - edit with care!

'use server';

/**
 * @fileOverview Generates a financial summary for a given time period.
 *
 * - generateFinancialSummary - A function that generates the financial summary.
 * - GenerateFinancialSummaryInput - The input type for the generateFinancialSummary function.
 * - GenerateFinancialSummaryOutput - The return type for the generateFinancialSummary function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateFinancialSummaryInputSchema = z.object({
  timePeriod: z
    .enum(['weekly', 'monthly'])
    .describe('The time period for the financial summary.'),
  revenue: z.number().describe('The total revenue for the time period.'),
  expenses: z.number().describe('The total expenses for the time period.'),
  profit: z.number().describe('The total profit for the time period.'),
  pastRevenue: z.number().optional().describe('The total revenue from the previous time period, if relevant.'),
  pastExpenses: z.number().optional().describe('The total expenses from the previous time period, if relevant.'),
  pastProfit: z.number().optional().describe('The total profit from the previous time period, if relevant.'),
});
export type GenerateFinancialSummaryInput = z.infer<
  typeof GenerateFinancialSummaryInputSchema
>;

const GenerateFinancialSummaryOutputSchema = z.object({
  summary: z
    .string()
    .describe('A summary of the financial data for the given time period.'),
});
export type GenerateFinancialSummaryOutput = z.infer<
  typeof GenerateFinancialSummaryOutputSchema
>;

export async function generateFinancialSummary(
  input: GenerateFinancialSummaryInput
): Promise<GenerateFinancialSummaryOutput> {
  return generateFinancialSummaryFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateFinancialSummaryPrompt',
  input: {schema: GenerateFinancialSummaryInputSchema},
  output: {schema: GenerateFinancialSummaryOutputSchema},
  prompt: `You are an expert financial analyst. Generate a concise summary of the financial data for the specified time period.

Consider the current revenue, expenses, and profit to give a brief overview of the company's financial health.

Time Period: {{timePeriod}}
Revenue: {{revenue}}
Expenses: {{expenses}}
Profit: {{profit}}

{{#if pastRevenue}}
Past Revenue: {{pastRevenue}}
{{/if}}
{{#if pastExpenses}}
Past Expenses: {{pastExpenses}}
{{/if}}
{{#if pastProfit}}
Past Profit: {{pastProfit}}
{{/if}}

Analyze the data and provide a summary that highlights key trends and insights. Decide on your own if you should use the past stats or not. Focus on recent values if available.
`,
});

const generateFinancialSummaryFlow = ai.defineFlow(
  {
    name: 'generateFinancialSummaryFlow',
    inputSchema: GenerateFinancialSummaryInputSchema,
    outputSchema: GenerateFinancialSummaryOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
