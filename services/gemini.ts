import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult } from "../types";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

// Analyze the two screenshots to generate a structured report
export const analyzeCampaigns = async (
  propellerBase64: string,
  kadamBase64: string,
  mimeType: string = "image/png"
): Promise<AnalysisResult> => {
  const ai = getAI();

  const prompt = `
    Analyze these two screenshots of ad campaign dashboards.
    Image 1 (First image provided) represents COSTS (PropellerAds) - Buying traffic.
    Image 2 (Second image provided) represents REVENUE (Kadam) - Selling traffic.

    Your task is to:
    1. Identify matching data points (likely by Country/Geo codes like US, IN, BR, etc.) between the two images.
    2. Extract the Spend amount from PropellerAds and the Earnings/Revenue amount from Kadam for each country.
    3. Calculate Profit (Revenue - Spend) and ROI ((Profit / Spend) * 100) for each matching country.
    4. Identify "Bad Countries" where Profit is negative or ROI is very low (below -10%).
    5. Provide a summary of the total arbitrage performance.

    If exact country matches aren't visible, analyze the aggregate totals visible in the headers or footers of the tables.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: {
        parts: [
          {
            inlineData: {
              data: propellerBase64,
              mimeType: mimeType,
            },
          },
          {
            inlineData: {
              data: kadamBase64,
              mimeType: mimeType,
            },
          },
          { text: prompt },
        ],
      },
      config: {
        thinkingConfig: { thinkingBudget: 32768 }, // Max thinking for complex visual comparison
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            totalSpend: { type: Type.NUMBER, description: "Total amount spent across all campaigns found." },
            totalRevenue: { type: Type.NUMBER, description: "Total amount earned across all campaigns found." },
            netProfit: { type: Type.NUMBER, description: "Total Revenue - Total Spend." },
            totalROI: { type: Type.NUMBER, description: "Overall ROI percentage." },
            summary: { type: Type.STRING, description: "A brief textual summary of the performance." },
            countries: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  country: { type: Type.STRING },
                  spend: { type: Type.NUMBER },
                  revenue: { type: Type.NUMBER },
                  profit: { type: Type.NUMBER },
                  roi: { type: Type.NUMBER },
                  status: { type: Type.STRING, enum: ["good", "bad", "neutral"] },
                  recommendation: { type: Type.STRING },
                },
                required: ["country", "spend", "revenue", "profit", "roi", "status", "recommendation"],
              },
            },
            badCountries: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "List of country codes that are performing poorly.",
            },
          },
          required: ["totalSpend", "totalRevenue", "netProfit", "totalROI", "summary", "countries", "badCountries"],
        },
      },
    });

    if (response.text) {
      const result = JSON.parse(response.text) as AnalysisResult;
      // Add ID and Timestamp for history tracking
      result.id = crypto.randomUUID ? crypto.randomUUID() : Date.now().toString();
      result.timestamp = Date.now();
      return result;
    }
    throw new Error("No response text generated");
  } catch (error) {
    console.error("Analysis failed:", error);
    throw error;
  }
};

// Helper for file to base64
export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      // Remove the data URL prefix (e.g., "data:image/png;base64,")
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = (error) => reject(error);
  });
};