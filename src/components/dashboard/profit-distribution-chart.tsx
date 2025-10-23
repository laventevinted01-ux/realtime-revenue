"use client";
import { Pie, PieChart, Cell } from "recharts";
import {
  ChartContainer,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";


interface ProfitDistributionChartProps {
    data: { name: string; profit: number; fill: string; }[];
}

const chartConfig = {
    profit: {
      label: "Bénéfice",
    }
};
  
export function ProfitDistributionChart({ data }: ProfitDistributionChartProps) {
    const totalProfit = data.reduce((acc, entry) => acc + entry.profit, 0);
  return (
    <ChartContainer config={chartConfig} className="min-h-[150px] w-full">
       <PieChart accessibilityLayer>
          <Pie
            data={data}
            dataKey="profit"
            nameKey="name"
            cx="50%"
            cy="50%"
            outerRadius={60}
            label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
            labelLine={false}
          >
            {data.map((entry) => (
              <Cell key={`cell-${entry.name}`} fill={entry.fill} />
            ))}
          </Pie>
          <ChartLegend content={<ChartLegendContent />} />
        </PieChart>
    </ChartContainer>
  );
}

export function ProfitDistributionChartSkeleton() {
    return <Skeleton className="h-[150px] w-full" />
}
