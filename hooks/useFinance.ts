
import { useState, useEffect } from 'react';
import { Transaction, UserSettings } from '../types';

const STORAGE_KEY_TX = 'ai_guard_transactions';
const STORAGE_KEY_SETTINGS = 'ai_guard_settings';

const DEFAULT_CATEGORIES = ['Alimentação', 'Transporte', 'Lazer', 'Contas', 'Saúde', 'Educação', 'Outros'];

export const useFinance = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [settings, setSettings] = useState<UserSettings>({
    name: '',
    monthlyIncome: 0,
    savingsGoal: 0,
    hourlyRate: 0,
    isCoupleMode: false,
    onboarded: false,
    categories: DEFAULT_CATEGORIES
  });

  useEffect(() => {
    const storedTx = localStorage.getItem(STORAGE_KEY_TX);
    const storedSettings = localStorage.getItem(STORAGE_KEY_SETTINGS);
    
    if (storedTx) setTransactions(JSON.parse(storedTx));
    if (storedSettings) {
      const parsedSettings = JSON.parse(storedSettings);
      // Migration: Ensure categories exist in old saved data
      if (!parsedSettings.categories) {
        parsedSettings.categories = DEFAULT_CATEGORIES;
      }
      setSettings(parsedSettings);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_TX, JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
  }, [settings]);

  const addTransaction = (tx: Omit<Transaction, 'id' | 'date'>) => {
    const newTx: Transaction = {
      ...tx,
      id: crypto.randomUUID(),
      date: new Date().toISOString()
    };
    setTransactions(prev => [newTx, ...prev]);
  };

  const deleteTransaction = (id: string) => {
    setTransactions(prev => prev.filter(t => t.id !== id));
  };

  const updateSettings = (newSettings: UserSettings) => {
    setSettings(newSettings);
  };

  const addCategory = (name: string) => {
    if (!name.trim() || settings.categories.includes(name.trim())) return;
    updateSettings({
      ...settings,
      categories: [...settings.categories, name.trim()]
    });
  };

  const removeCategory = (name: string) => {
    updateSettings({
      ...settings,
      categories: settings.categories.filter(c => c !== name)
    });
  };

  const renameCategory = (oldName: string, newName: string) => {
    if (!newName.trim() || settings.categories.includes(newName.trim())) return;
    
    // Update settings
    updateSettings({
      ...settings,
      categories: settings.categories.map(c => c === oldName ? newName.trim() : c)
    });

    // Update existing transactions
    setTransactions(prev => prev.map(t => t.category === oldName ? { ...t, category: newName.trim() } : t));
  };

  const exportData = () => {
    const data = JSON.stringify({ transactions, settings }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup_ai_guard_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  };

  const importData = (jsonStr: string) => {
    try {
      const parsed = JSON.parse(jsonStr);
      if (parsed.transactions) setTransactions(parsed.transactions);
      if (parsed.settings) setSettings(parsed.settings);
      return true;
    } catch (e) {
      return false;
    }
  };

  return {
    transactions,
    settings,
    addTransaction,
    deleteTransaction,
    updateSettings,
    addCategory,
    removeCategory,
    renameCategory,
    exportData,
    importData
  };
};
