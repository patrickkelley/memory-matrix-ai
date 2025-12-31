
import { GoogleGenAI, Type } from "@google/genai";
import { AICoachResponse } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getCoachFeedback = async (
  level: number,
  score: number,
  status: 'win' | 'loss'
): Promise<AICoachResponse> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `The player just ${status} level ${level} with a total score of ${score}. 
      Provide a short, encouraging message, a memory technique tip, and a brief psychological analysis of why this level might be challenging.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            message: { type: Type.STRING, description: "A quick encouraging phrase." },
            tip: { type: Type.STRING, description: "A memory mnemonic or tip." },
            analysis: { type: Type.STRING, description: "Brief insight on visual-spatial memory." },
          },
          required: ["message", "tip", "analysis"],
        },
      },
    });

    return JSON.parse(response.text.trim());
  } catch (error) {
    console.error("Gemini API error:", error);
    return {
      message: "Keep pushing your limits!",
      tip: "Try chunking the pattern into smaller shapes.",
      analysis: "Visual-spatial memory improves with consistent training."
    };
  }
};
