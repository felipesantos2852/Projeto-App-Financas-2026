
import { GoogleGenAI, Type } from "@google/genai";
import { Transaction, TransactionType } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const parseTransactionText = async (text: string, categories: string[]): Promise<Partial<Transaction>> => {
  const categoriesList = categories.join(', ');
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Extraia dados financeiros deste texto: "${text}". 
    Categorias permitidas: [${categoriesList}]. Escolha a que melhor se encaixa.
    
    Regras de Negócio:
    1. Se o gasto parecer desnecessário ou luxo, marque como 'Supérfluo'. 
    2. Se for essencial (contas, comida básica, trabalho), marque como 'Essencial'. 
    3. Se for ganho de dinheiro, marque como 'Renda'.
    4. Identifique se o gasto é conjunto (ex: "compramos", "jantamos", "nossa conta", "para casa"). Marque isJoint como true se houver indício de pluralidade.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          amount: { type: Type.NUMBER },
          description: { type: Type.STRING },
          category: { type: Type.STRING },
          type: { 
            type: Type.STRING,
            description: "Deve ser 'Essencial', 'Supérfluo' ou 'Renda'"
          },
          isJoint: { type: Type.BOOLEAN }
        },
        required: ["amount", "description", "category", "type", "isJoint"]
      }
    }
  });

  try {
    const data = JSON.parse(response.text || '{}');
    return data;
  } catch (e) {
    console.error("Erro ao processar IA", e);
    return {};
  }
};

export const getCoachScolding = async (
  transactions: Transaction[], 
  settings: { hourlyRate: number; savingsGoal: number }
): Promise<string> => {
  const superflousTotal = transactions
    .filter(t => t.type === 'Supérfluo')
    .reduce((acc, t) => acc + t.amount, 0);
  
  const hoursWasted = (superflousTotal / settings.hourlyRate).toFixed(1);

  const prompt = `
    Aja como o "AI Guard", um policial financeiro sarcástico e rigoroso do ano de 2026.
    Contexto do usuário:
    - Gastos Supérfluos este mês: R$ ${superflousTotal}
    - Valor da hora de trabalho dele: R$ ${settings.hourlyRate}
    - Horas de vida "jogadas fora" em supérfluos: ${hoursWasted} horas.
    - Meta de economia: R$ ${settings.savingsGoal}
    
    Dê uma bronca curta (máximo 3 frases) e impactante sobre como ele está destruindo o futuro dele. Use termos como "suor", "tempo de vida" e "foco". Seja agressivo com os gastos inúteis.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt
  });

  return response.text || "Sem comentários. Você sabe o que fez.";
};
