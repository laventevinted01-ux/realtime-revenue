
"use client";

import { useState, useMemo } from 'react';
import { DashboardHeader } from "@/components/dashboard/header";
import { MetricCard, MetricCardSkeleton } from "@/components/dashboard/metric-card";
import { RevenueChart, RevenueChartSkeleton } from "@/components/dashboard/revenue-chart";
import { ProfitDistributionChart, ProfitDistributionChartSkeleton } from "@/components/dashboard/profit-distribution-chart";
import { DollarSign, ArrowDownCircle, TrendingUp, Users, ChevronLeft, ChevronRight } from "lucide-react";
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, Timestamp } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { addDays, subDays, startOfWeek, endOfWeek, format, startOfMonth, endOfMonth, subMonths, addMonths, isFuture } from 'date-fns';
import { fr } from 'date-fns/locale';


interface Article {
  id: string;
  name: string;
  purchasePrice: number;
  sellingPrice: number;
  shippingCost: number;
  investmentFabio: number;
  investmentAntonin: number;
  investmentMartin: number;
  createdAt: Timestamp;
}

interface Subscription {
  id: string;
  name: string;
  monthlyCost: number;
}

const generateWeeklyData = (articles: Article[], subscriptions: Subscription[], week: Date) => {
    const weeklyData: { date: string; revenue: number; expenses: number }[] = [];
    const dailySubscriptionCost = subscriptions.reduce((acc, sub) => acc + sub.monthlyCost, 0) / 30; // Approximate daily cost
    for (let i = 0; i < 7; i++) {
        const day = addDays(startOfWeek(week, { weekStartsOn: 1 }), i);
        const dailyArticles = articles.filter(a => a.createdAt && a.createdAt.toDate().toDateString() === day.toDateString());
        const revenue = dailyArticles.reduce((acc, article) => acc + article.sellingPrice, 0);
        const articleCosts = dailyArticles.reduce((acc, article) => acc + article.purchasePrice + article.shippingCost, 0);
        
        weeklyData.push({
            date: format(day, 'EEE', { locale: fr }),
            revenue: revenue,
            expenses: articleCosts + dailySubscriptionCost,
        });
    }
    return weeklyData;
};

const generateMonthlyData = (articles: Article[], subscriptions: Subscription[], month: Date) => {
    const monthlyData: { date: string; revenue: number; expenses: number }[] = [];
    const start = startOfMonth(month);
    const end = endOfMonth(month);

    const weeksInMonth = Math.ceil(end.getDate() / 7);
    const weeklySubscriptionCost = subscriptions.reduce((acc, sub) => acc + sub.monthlyCost, 0) / weeksInMonth;

    for (let i = 1; i <= weeksInMonth; i++) {
        monthlyData.push({
            date: `Semaine ${i}`,
            revenue: 0,
            expenses: weeklySubscriptionCost
        });
    }
     articles.forEach(article => {
        if (article.createdAt) {
          const articleDate = article.createdAt.toDate();
          if (articleDate >= start && articleDate <= end) {
            const weekOfMonth = Math.floor((articleDate.getDate() - 1) / 7);
            if(monthlyData[weekOfMonth]) {
              monthlyData[weekOfMonth].revenue += article.sellingPrice;
              monthlyData[weekOfMonth].expenses += article.purchasePrice + article.shippingCost;
            }
          }
        }
    });

    return monthlyData;
};


export default function DashboardPage() {
  const { firestore } = useFirestore();
  const { user } = useUser();
  const [timeframe, setTimeframe] = useState<'monthly' | 'weekly'>('monthly');
  const [currentDate, setCurrentDate] = useState(new Date());

  const articlesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return collection(firestore, 'users', user.uid, 'articles');
  }, [firestore, user]);

  const subscriptionsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return collection(firestore, 'users', user.uid, 'subscriptions');
  }, [firestore, user]);

  const { data: allArticles, isLoading: isLoadingArticles } = useCollection<Article>(articlesQuery);
  const { data: subscriptions, isLoading: isLoadingSubscriptions } = useCollection<Subscription>(subscriptionsQuery);
  
  const periodArticles = useMemo(() => {
    if (!allArticles) return [];
    if (timeframe === 'monthly') {
      const start = startOfMonth(currentDate);
      const end = endOfMonth(currentDate);
      return allArticles.filter(a => a.createdAt && a.createdAt.toDate() >= start && a.createdAt.toDate() <= end);
    } else { // weekly
      const start = startOfWeek(currentDate, { weekStartsOn: 1 });
      const end = endOfWeek(currentDate, { weekStartsOn: 1 });
      return allArticles.filter(a => a.createdAt && a.createdAt.toDate() >= start && a.createdAt.toDate() <= end);
    }
  }, [allArticles, currentDate, timeframe]);
  
  const financialMetrics = useMemo(() => {
    const articlesToUse = periodArticles;
    if (!articlesToUse || !subscriptions) {
      return {
        totalRevenue: 0,
        totalExpenses: 0,
        totalProfit: 0,
        profitDistribution: [],
      };
    }

    const totalRevenue = articlesToUse.reduce((acc, article) => acc + article.sellingPrice, 0);
    const articleCosts = articlesToUse.reduce((acc, article) => acc + article.purchasePrice + article.shippingCost, 0);
    
    let subscriptionCosts = 0;
    if (timeframe === 'monthly') {
        subscriptionCosts = subscriptions.reduce((acc, sub) => acc + sub.monthlyCost, 0);
    } else { // weekly
        subscriptionCosts = subscriptions.reduce((acc, sub) => acc + (sub.monthlyCost / 4.33) , 0); // Average weeks in month
    }

    const totalExpenses = articleCosts + subscriptionCosts;
    const grossProfit = totalRevenue - totalExpenses;

    let totalInvestmentProfit = 0;
    const profitsPerInvestor = { fabio: 0, antonin: 0, martin: 0 };

    articlesToUse.forEach(article => {
        const articleProfit = article.sellingPrice - article.purchasePrice - article.shippingCost;
        if (articleProfit > 0) {
            const fabioProfit = articleProfit * (article.investmentFabio / 100);
            const antoninProfit = articleProfit * (article.investmentAntonin / 100);
            const martinProfit = articleProfit * (article.investmentMartin / 100);
            
            profitsPerInvestor.fabio += fabioProfit;
            profitsPerInvestor.antonin += antoninProfit;
            profitsPerInvestor.martin += martinProfit;
            totalInvestmentProfit += articleProfit;
        }
    });
    
    let profitAfterSubscriptions = totalInvestmentProfit;
    if (timeframe === 'monthly') {
        profitAfterSubscriptions -= subscriptions.reduce((acc, sub) => acc + sub.monthlyCost, 0);
    } else {
        profitAfterSubscriptions -= subscriptions.reduce((acc, sub) => acc + (sub.monthlyCost / 4.33), 0);
    }


    let distributedFabioProfit = 0;
    let distributedAntoninProfit = 0;
    let distributedMartinProfit = 0;

    if (totalInvestmentProfit > 0 && profitAfterSubscriptions > 0) {
        const fabioShare = profitsPerInvestor.fabio / totalInvestmentProfit;
        const antoninShare = profitsPerInvestor.antonin / totalInvestmentProfit;
        const martinShare = profitsPerInvestor.martin / totalInvestmentProfit;

        distributedFabioProfit = profitAfterSubscriptions * fabioShare;
        distributedAntoninProfit = profitAfterSubscriptions * antoninShare;
        distributedMartinProfit = profitAfterSubscriptions * martinShare;
    }

    const totalDistributedProfit = distributedFabioProfit + distributedAntoninProfit + distributedMartinProfit;
    const companyProfit = Math.max(0, grossProfit - totalDistributedProfit);

    const profitDistribution = [
      { name: 'Fabio', profit: Math.max(0, distributedFabioProfit), fill: 'hsl(var(--chart-1))' },
      { name: 'Antonin', profit: Math.max(0, distributedAntoninProfit), fill: 'hsl(var(--chart-2))' },
      { name: 'Martin', profit: Math.max(0, distributedMartinProfit), fill: 'hsl(var(--chart-3))' },
    ];
    
    return { totalRevenue, totalExpenses, totalProfit: companyProfit, profitDistribution };
  }, [periodArticles, subscriptions, timeframe]);

  const chartData = useMemo(() => {
    if (!allArticles || !subscriptions) return [];
    
    const articlesToUse = periodArticles;
    
    if (timeframe === 'monthly') {
        return generateMonthlyData(articlesToUse, subscriptions, currentDate);
    }
    return generateWeeklyData(articlesToUse, subscriptions, currentDate);
  }, [timeframe, periodArticles, allArticles, subscriptions, currentDate]);

  const handlePrevious = () => {
    if (timeframe === 'monthly') {
      setCurrentDate(subMonths(currentDate, 1));
    } else {
      setCurrentDate(subDays(currentDate, 7));
    }
  };

  const handleNext = () => {
    if (timeframe === 'monthly') {
      setCurrentDate(addMonths(currentDate, 1));
    } else {
      setCurrentDate(addDays(currentDate, 7));
    }
  };

  const formatDateRange = () => {
    if (timeframe === 'monthly') {
      return format(currentDate, 'MMMM yyyy', { locale: fr });
    } else {
      const start = startOfWeek(currentDate, { weekStartsOn: 1 });
      const end = endOfWeek(currentDate, { weekStartsOn: 1 });
      return `Du ${format(start, 'd MMM')} au ${format(end, 'd MMM yyyy', { locale: fr })}`;
    }
  };


  const isLoading = isLoadingArticles || isLoadingSubscriptions;
  const isNextDisabled = isFuture(timeframe === 'monthly' ? startOfMonth(addMonths(currentDate, 1)) : startOfWeek(addDays(currentDate, 7), { weekStartsOn: 1 }));


  return (
    <div className="flex flex-1 flex-col">
      <DashboardHeader />
      <main className="flex-1 space-y-6 p-4 sm:p-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {isLoading ? (
            <>
              <MetricCardSkeleton />
              <MetricCardSkeleton />
              <MetricCardSkeleton />
            </>
          ) : (
            <>
              <MetricCard
                title="Chiffre d'affaires"
                value={financialMetrics.totalRevenue}
                icon={DollarSign}
              />
              <MetricCard
                title="Dépenses totales"
                value={financialMetrics.totalExpenses}
                icon={ArrowDownCircle}
              />
              <MetricCard
                title="Bénéfice"
                value={financialMetrics.totalProfit}
                icon={TrendingUp}
              />
            </>
          )}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div>
                            <CardTitle>Revenus vs. Dépenses</CardTitle>
                            <CardDescription>{formatDateRange()}</CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                           <Button variant="outline" size="icon" className="h-8 w-8" onClick={handlePrevious}>
                                <ChevronLeft className="h-4 w-4" />
                                <span className="sr-only">Période précédente</span>
                            </Button>
                            <div className="flex gap-1 rounded-md bg-muted p-1">
                                <Button variant={timeframe === 'monthly' ? 'default' : 'ghost'} size="sm" onClick={() => setTimeframe('monthly')} className="h-7 px-3">
                                    Mensuel
                                </Button>
                                <Button variant={timeframe === 'weekly' ? 'default' : 'ghost'} size="sm" onClick={() => setTimeframe('weekly')} className="h-7 px-3">
                                    Hebdomadaire
                                </Button>
                            </div>
                            <Button variant="outline" size="icon" className="h-8 w-8" onClick={handleNext} disabled={isNextDisabled}>
                                <ChevronRight className="h-4 w-4" />
                                <span className="sr-only">Période suivante</span>
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    {isLoading ? <RevenueChartSkeleton /> : <RevenueChart data={chartData} />}
                </CardContent>
            </Card>
          </div>
          <div className="lg:col-span-2 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-1">
             <Card>
                <CardHeader>
                    <div className="flex items-center gap-2">
                        <Users className="h-6 w-6 text-primary" />
                        <CardTitle>Bénéfices par Associé</CardTitle>
                    </div>
                    <CardDescription>
                        Répartition des bénéfices pour la période sélectionnée.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                   {isLoading ? <ProfitDistributionChartSkeleton /> : <ProfitDistributionChart data={financialMetrics.profitDistribution} />}
                </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
