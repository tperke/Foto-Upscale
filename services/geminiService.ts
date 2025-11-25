import { GoogleGenAI } from "@google/genai";
import { UpscaleResolution, ImageAsset } from "../types";

// Helper to ensure we get a valid key before making requests
export const ensureApiKey = async (): Promise<boolean> => {
  if (window.aistudio && window.aistudio.hasSelectedApiKey) {
    const hasKey = await window.aistudio.hasSelectedApiKey();
    return hasKey;
  }
  return false;
};

export const requestApiKey = async (): Promise<void> => {
  if (window.aistudio && window.aistudio.openSelectKey) {
    await window.aistudio.openSelectKey();
  } else {
    console.warn("AI Studio key selection not available in this environment.");
  }
};

export const upscaleImage = async (
  sourceImage: ImageAsset,
  resolution: UpscaleResolution,
  promptEnhancement: string = ""
): Promise<string> => {
  // Always create a new instance to grab the latest selected key from process.env.API_KEY
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Determine a prompt that encourages upscaling and fidelity
  const basePrompt = "Generate a high-fidelity version of this image. Improve sharpness, reduce noise, and enhance details while maintaining the original composition and subject matter perfectly.";
  const finalPrompt = promptEnhancement ? `${basePrompt} Note: ${promptEnhancement}` : basePrompt;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [
          {
            inlineData: {
              data: sourceImage.data,
              mimeType: sourceImage.mimeType,
            },
          },
          {
            text: finalPrompt,
          },
        ],
      },
      config: {
        imageConfig: {
          imageSize: resolution,
          // We let aspectRatio default or we could infer it, 
          // but for editing/upscaling, usually we want to respect the input or the model's default behavior for the size.
          // Gemini 3 Pro Image supports specific sizes.
        },
      },
    });

    // Extract image from response
    if (response.candidates && response.candidates.length > 0) {
      const candidate = response.candidates[0];
      const parts = candidate.content?.parts;
      
      if (parts) {
        for (const part of parts) {
          if (part.inlineData && part.inlineData.data) {
            return part.inlineData.data;
          }
        }
      }
    }

    throw new Error("No image data found in the response.");

  } catch (error: any) {
    console.error("Gemini API Error:", error);
    throw new Error(error.message || "Failed to upscale image.");
  }
};