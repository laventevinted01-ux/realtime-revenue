
"use client";

import { useState } from 'react';
import { collection, doc } from 'firebase/firestore';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { addDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PlusCircle, Trash2 } from 'lucide-react';
import { DashboardHeader } from '@/components/dashboard/header';

interface Subscription {
  id: string;
  name: string;
  monthlyCost: number;
}

export default function SubscriptionsPage() {
  const { firestore } = useFirestore();
  const { user } = useUser();
  const [newSubscription, setNewSubscription] = useState<Omit<Subscription, 'id'>>({ name: '', monthlyCost: 0 });

  const subscriptionsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return collection(firestore, 'users', user.uid, 'subscriptions');
  }, [firestore, user]);

  const { data: subscriptions, isLoading } = useCollection<Subscription>(subscriptionsQuery);

  const handleAddSubscription = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subscriptionsQuery) return;
    addDocumentNonBlocking(subscriptionsQuery, {
      ...newSubscription,
      monthlyCost: Number(newSubscription.monthlyCost),
    });
    setNewSubscription({ name: '', monthlyCost: 0 });
  };
  
  const handleDeleteSubscription = (subscriptionId: string) => {
    if (!subscriptionsQuery) return;
    const subscriptionRef = doc(subscriptionsQuery, subscriptionId);
    deleteDocumentNonBlocking(subscriptionRef);
  };

  return (
    <div className="flex flex-1 flex-col">
      <DashboardHeader />
      <main className="flex-1 space-y-6 p-4 sm:p-6">
        <Card>
          <CardHeader>
            <CardTitle>Ajouter un nouvel abonnement</CardTitle>
            <CardDescription>
              Remplissez les détails ci-dessous pour ajouter un nouvel abonnement.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddSubscription} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 items-end">
              <div className="space-y-2">
                <Label htmlFor="name">Nom de l'abonnement</Label>
                <Input
                  id="name"
                  value={newSubscription.name}
                  onChange={(e) => setNewSubscription({ ...newSubscription, name: e.target.value })}
                  placeholder="Ex: Logiciel de comptabilité"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="monthlyCost">Coût mensuel (€)</Label>
                <Input
                  id="monthlyCost"
                  type="number"
                  value={newSubscription.monthlyCost}
                  onChange={(e) => setNewSubscription({ ...newSubscription, monthlyCost: parseFloat(e.target.value) || 0 })}
                  placeholder="Ex: 29.99"
                  required
                />
              </div>
              <Button type="submit" className="w-full sm:w-auto">
                <PlusCircle className="mr-2 h-4 w-4" />
                Ajouter l'abonnement
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Liste des abonnements</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {isLoading && <p>Chargement des abonnements...</p>}
              {!isLoading && subscriptions?.length === 0 && <p>Aucun abonnement à afficher.</p>}
              {subscriptions && subscriptions.map((sub) => (
                <div key={sub.id} className="flex items-center justify-between rounded-md border p-4">
                  <div>
                    <p className="font-medium">{sub.name}</p>
                    <p className="text-sm text-muted-foreground">
                      Coût: {sub.monthlyCost}€/mois
                    </p>
                  </div>
                   <Button variant="ghost" size="icon" onClick={() => handleDeleteSubscription(sub.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
