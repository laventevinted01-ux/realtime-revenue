"use client";

import { useState, useTransition, useEffect, useMemo } from "react";
import { BrainCircuit, Sparkles } from "lucide-react";
import { getFinancialSummary } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

interface AiSummaryProps {
    revenue: number;
    expenses: number;
    profit: number;
}

export function AiSummary({ revenue, expenses, profit }: AiSummaryProps) {
  const [isPending, startTransition] = useTransition();
  const [summary, setSummary] = useState("");
  const { toast } = useToast();

  const handleGenerateSummary = (timePeriod: "weekly" | "monthly") => {
    startTransition(async () => {
      setSummary(""); // Clear previous summary
      const result = await getFinancialSummary({
        timePeriod,
        revenue,
        expenses,
        profit,
      });

      if (result.success && result.summary) {
        setSummary(result.summary);
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description: result.error || "An unknown error occurred.",
        });
      }
    });
  };

  const hasData = useMemo(() => revenue > 0 || expenses > 0 || profit > 0, [revenue, expenses, profit]);

  return (
    <Card className="flex flex-col h-full">
      <CardHeader>
        <div className="flex items-center gap-2">
          <BrainCircuit className="h-6 w-6 text-primary" />
          <CardTitle className="font-headline">Smart Summary</CardTitle>
        </div>
        <CardDescription>
          Générez un résumé de vos performances financières grâce à l'IA.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-grow">
        {isPending ? (
          <div className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        ) : summary ? (
          <div className="text-sm text-foreground space-y-4">
            <p>{summary}</p>
          </div>
        ) : (
          <div className="flex h-full min-h-[80px] items-center justify-center rounded-md border border-dashed text-center text-sm text-muted-foreground">
            <p>Sélectionnez une période pour générer votre résumé financier.</p>
          </div>
        )}
      </CardContent>
      <div className="border-t p-4 flex gap-2">
        <Button
          onClick={() => handleGenerateSummary("weekly")}
          disabled={isPending || !hasData}
          className="w-full"
        >
          <Sparkles className="mr-2 h-4 w-4" />
          {isPending ? "Analyse..." : "Résumé Hebdomadaire"}
        </Button>
        <Button
          onClick={() => handleGenerateSummary("monthly")}
          disabled={isPending || !hasData}
          variant="secondary"
          className="w-full"
        >
          <Sparkles className="mr-2 h-4 w-4" />
          {isPending ? "Analyse..." : "Résumé Mensuel"}
        </Button>
      </div>
    </Card>
  );
}
