
"use client";

import { useState } from 'react';
import { collection, doc, serverTimestamp } from 'firebase/firestore';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { addDocumentNonBlocking, deleteDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PlusCircle, Trash2, Edit, Save, XCircle } from 'lucide-react';
import { DashboardHeader } from '@/components/dashboard/header';

interface Article {
  id: string;
  name: string;
  purchasePrice: number;
  sellingPrice: number;
  shippingCost: number;
  investmentFabio: number;
  investmentAntonin: number;
  investmentMartin: number;
  createdAt: any;
}

type EditableArticle = Omit<Article, 'id' | 'createdAt'>;

const defaultInvestment = parseFloat((100 / 3).toFixed(1));
const initialNewArticleState: EditableArticle = {
  name: '',
  purchasePrice: 0,
  sellingPrice: 0,
  shippingCost: 0,
  investmentFabio: defaultInvestment,
  investmentAntonin: defaultInvestment,
  investmentMartin: defaultInvestment
};

export default function ArticlesPage() {
  const { firestore } = useFirestore();
  const { user } = useUser();
  const [newArticle, setNewArticle] = useState<EditableArticle>(initialNewArticleState);
  
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);
  const [editingArticleData, setEditingArticleData] = useState<EditableArticle | null>(null);

  const articlesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return collection(firestore, 'users', user.uid, 'articles');
  }, [firestore, user]);

  const { data: articles, isLoading } = useCollection<Article>(articlesQuery);

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    e.target.select();
  };

  const handleAddArticle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!articlesQuery) return;

    const totalInvestment = newArticle.investmentFabio + newArticle.investmentAntonin + newArticle.investmentMartin;
    if (Math.abs(totalInvestment - 100) > 0.1) {
      alert("La somme des investissements doit être égale à 100%.");
      return;
    }

    addDocumentNonBlocking(articlesQuery, {
      ...newArticle,
      purchasePrice: Number(newArticle.purchasePrice),
      sellingPrice: Number(newArticle.sellingPrice),
      shippingCost: Number(newArticle.shippingCost),
      investmentFabio: Number(newArticle.investmentFabio),
      investmentAntonin: Number(newArticle.investmentAntonin),
      investmentMartin: Number(newArticle.investmentMartin),
      createdAt: serverTimestamp(),
    });
    setNewArticle(initialNewArticleState);
  };

  const handleDeleteArticle = (articleId: string) => {
    if (!articlesQuery) return;
    const articleRef = doc(articlesQuery, articleId);
    deleteDocumentNonBlocking(articleRef);
  };

  const handleInvestmentChange = (investor: 'investmentFabio' | 'investmentAntonin' | 'investmentMartin', value: string, target: 'new' | 'edit') => {
    const parsedValue = parseFloat(value) || 0;
    if (target === 'new') {
        setNewArticle(prev => ({ ...prev, [investor]: parsedValue }));
    } else if (editingArticleData) {
        setEditingArticleData(prev => prev ? { ...prev, [investor]: parsedValue } : null);
    }
  };
  
  const handleEditClick = (article: Article) => {
    setEditingArticleId(article.id);
    setEditingArticleData({
        name: article.name,
        purchasePrice: article.purchasePrice,
        sellingPrice: article.sellingPrice,
        shippingCost: article.shippingCost,
        investmentFabio: article.investmentFabio,
        investmentAntonin: article.investmentAntonin,
        investmentMartin: article.investmentMartin,
    });
  };

  const handleCancelEdit = () => {
    setEditingArticleId(null);
    setEditingArticleData(null);
  };

  const handleSaveEdit = (articleId: string) => {
    if (!articlesQuery || !editingArticleData) return;
    
    const totalInvestment = editingArticleData.investmentFabio + editingArticleData.investmentAntonin + editingArticleData.investmentMartin;
    if (Math.abs(totalInvestment - 100) > 0.1) {
      alert("La somme des investissements doit être égale à 100%.");
      return;
    }

    const articleRef = doc(articlesQuery, articleId);
    updateDocumentNonBlocking(articleRef, {
        ...editingArticleData,
        purchasePrice: Number(editingArticleData.purchasePrice),
        sellingPrice: Number(editingArticleData.sellingPrice),
        shippingCost: Number(editingArticleData.shippingCost),
        investmentFabio: Number(editingArticleData.investmentFabio),
        investmentAntonin: Number(editingArticleData.investmentAntonin),
        investmentMartin: Number(editingArticleData.investmentMartin),
    });
    handleCancelEdit();
  };

  const handleEditingChange = (field: keyof EditableArticle, value: string | number) => {
    if (editingArticleData) {
        setEditingArticleData({ ...editingArticleData, [field]: value });
    }
  };


  return (
    <div className="flex flex-1 flex-col">
      <DashboardHeader />
      <main className="flex-1 space-y-6 p-4 sm:p-6">
        <Card>
          <CardHeader>
            <CardTitle>Ajouter un nouvel article</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddArticle} className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nom de l'article</Label>
                  <Input
                    id="name"
                    value={newArticle.name}
                    onChange={(e) => setNewArticle({ ...newArticle, name: e.target.value })}
                    placeholder="Ex: T-shirt"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="purchasePrice">Prix d'achat (€)</Label>
                  <Input
                    id="purchasePrice"
                    type="number"
                    value={newArticle.purchasePrice}
                    onChange={(e) => setNewArticle({ ...newArticle, purchasePrice: parseFloat(e.target.value) || 0 })}
                    onFocus={handleFocus}
                    placeholder="Ex: 10"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sellingPrice">Prix de vente (€)</Label>
                  <Input
                    id="sellingPrice"
                    type="number"
                    value={newArticle.sellingPrice}
                    onChange={(e) => setNewArticle({ ...newArticle, sellingPrice: parseFloat(e.target.value) || 0 })}
                    onFocus={handleFocus}
                    placeholder="Ex: 25"
                    required
                  />
                </div>
                 <div className="space-y-2">
                  <Label htmlFor="shippingCost">Frais de port (€)</Label>
                  <Input
                    id="shippingCost"
                    type="number"
                    value={newArticle.shippingCost}
                    onChange={(e) => setNewArticle({ ...newArticle, shippingCost: parseFloat(e.target.value) || 0 })}
                    onFocus={handleFocus}
                    placeholder="Ex: 5.99"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                 <div className="space-y-2">
                  <Label htmlFor="investmentFabio">Investissement Fabio (%)</Label>
                  <Input
                    id="investmentFabio"
                    type="number"
                    value={newArticle.investmentFabio}
                    onChange={(e) => handleInvestmentChange('investmentFabio', e.target.value, 'new')}
                    onFocus={handleFocus}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="investmentAntonin">Investissement Antonin (%)</Label>
                  <Input
                    id="investmentAntonin"
                    type="number"
                    value={newArticle.investmentAntonin}
                    onChange={(e) => handleInvestmentChange('investmentAntonin', e.target.value, 'new')}
                    onFocus={handleFocus}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="investmentMartin">Investissement Martin (%)</Label>
                  <Input
                    id="investmentMartin"
                    type="number"
                    value={newArticle.investmentMartin}
                    onChange={(e) => handleInvestmentChange('investmentMartin', e.target.value, 'new')}
                    onFocus={handleFocus}
                    required
                  />
                </div>
              </div>
              
              <Button type="submit" className="w-full sm:w-auto">
                <PlusCircle className="mr-2 h-4 w-4" />
                Ajouter l'article
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Liste des articles</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {isLoading && <p>Chargement des articles...</p>}
              {!isLoading && articles?.length === 0 && <p>Aucun article à afficher.</p>}
              {articles && articles.map((article) => (
                <div key={article.id} className="rounded-md border p-4">
                  {editingArticleId === article.id && editingArticleData ? (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <Input value={editingArticleData.name} onChange={e => handleEditingChange('name', e.target.value)} placeholder="Nom"/>
                            <Input type="number" value={editingArticleData.purchasePrice} onChange={e => handleEditingChange('purchasePrice', parseFloat(e.target.value) || 0)} placeholder="Prix d'achat" onFocus={handleFocus}/>
                            <Input type="number" value={editingArticleData.sellingPrice} onChange={e => handleEditingChange('sellingPrice', parseFloat(e.target.value) || 0)} placeholder="Prix de vente" onFocus={handleFocus}/>
                            <Input type="number" value={editingArticleData.shippingCost} onChange={e => handleEditingChange('shippingCost', parseFloat(e.target.value) || 0)} placeholder="Frais de port" onFocus={handleFocus}/>
                        </div>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <Input type="number" value={editingArticleData.investmentFabio} onChange={(e) => handleInvestmentChange('investmentFabio', e.target.value, 'edit')} placeholder="Invest. Fabio (%)" onFocus={handleFocus}/>
                            <Input type="number" value={editingArticleData.investmentAntonin} onChange={(e) => handleInvestmentChange('investmentAntonin', e.target.value, 'edit')} placeholder="Invest. Antonin (%)" onFocus={handleFocus}/>
                            <Input type="number" value={editingArticleData.investmentMartin} onChange={(e) => handleInvestmentChange('investmentMartin', e.target.value, 'edit')} placeholder="Invest. Martin (%)" onFocus={handleFocus}/>
                        </div>
                        <div className="flex justify-end gap-2">
                            <Button variant="ghost" size="icon" onClick={handleCancelEdit}><XCircle className="h-4 w-4" /></Button>
                            <Button variant="ghost" size="icon" onClick={() => handleSaveEdit(article.id)}><Save className="h-4 w-4" /></Button>
                        </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{article.name}</p>
                        <p className="text-sm text-muted-foreground">
                          Achat: {article.purchasePrice}€ | Vente: {article.sellingPrice}€ | Frais de port: {article.shippingCost}€
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Investissements: Fabio: {Number(article.investmentFabio).toFixed(1)}% | Antonin: {Number(article.investmentAntonin).toFixed(1)}% | Martin: {Number(article.investmentMartin).toFixed(1)}%
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleEditClick(article)}>
                            <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteArticle(article.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
