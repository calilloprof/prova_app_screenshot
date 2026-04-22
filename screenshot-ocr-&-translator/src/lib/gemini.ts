import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface OCRResult {
  originalText: string;
  translatedText: string | null;
  detectedLanguage: string;
}

export async function processScreenshot(base64Image: string, mimeType: string): Promise<OCRResult> {
  const response = await ai.models.generateContent({
    model: "gemini-2.0-flash",
    contents: [
      {
        parts: [
          {
            text: "Extract all text from this screenshot. If the text is not in Italian, translate it to Italian. Return the result as JSON.",
          },
          {
            inlineData: {
              data: base64Image,
              mimeType: mimeType,
            },
          },
        ],
      },
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          originalText: {
            type: Type.STRING,
            description: "The full text extracted from the image.",
          },
          translatedText: {
            type: Type.STRING,
            description: "The translation in Italian. If the original text is already in Italian, this should be null or the same as originalText.",
            nullable: true,
          },
          detectedLanguage: {
            type: Type.STRING,
            description: "The detected language of the original text.",
          },
        },
        required: ["originalText", "detectedLanguage"],
      },
    },
  });

  try {
    const result = JSON.parse(response.text || "{}");
    return {
      originalText: result.originalText || "",
      translatedText: result.translatedText || null,
      detectedLanguage: result.detectedLanguage || "unknown",
    };
  } catch (error) {
    console.error("Error parsing Gemini response:", error);
    throw new Error("Failed to process the image. Please try again.");
  }
}
