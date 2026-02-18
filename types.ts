
export type TransactionType = 'Essencial' | 'Supérfluo' | 'Renda';

export interface Transaction {
  id: string;
  date: string;
  amount: number;
  description: string;
  category: string;
  type: TransactionType;
  isJoint: boolean;
}

export interface UserSettings {
  name: string;
  monthlyIncome: number;
  savingsGoal: number;
  hourlyRate: number;
  isCoupleMode: boolean;
  onboarded: boolean;
  categories: string[];
}

export enum AppTab {
  DASHBOARD = 'dashboard',
  HISTORY = 'history',
  COACH = 'coach',
  SETTINGS = 'settings'
}
