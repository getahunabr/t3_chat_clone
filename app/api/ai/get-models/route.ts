import { NextResponse } from "next/server";

interface OpenRouterModel {
  id: string;
  name: string;
  description: string;
  content_length?: number;
  pricing?: {
    prompt?: string;
    completion?: string;
  };
  architecture?: Record<string, unknown>;
  top_providers?: Record<string, unknown>;
}

export async function GET() {
  try {
    const response = await fetch("https://openRouter.ai/api/v1/models", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
      },
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch models: ${response.statusText}`);
    }
    const data = (await response.json()) as { data: OpenRouterModel[] };

    const freeModels = data.data.filter((model) => {
      const promptPrice = parseFloat(model.pricing?.prompt || "0");
      const completionPrice = parseFloat(model.pricing?.completion || "0");

      return promptPrice === 0 && completionPrice === 0;
    });
    const formatModels = freeModels.map((model) => ({
      id: model.id,
      name: model.name,
      description: model.description,
      content_length: model.content_length,
      pricing: model.pricing,
      architecture: model.architecture,
      top_providers: model.top_providers,
    }));
    return NextResponse.json({ model: formatModels });
  } catch (error) {
    console.error("Error fetching models:", error);
    return NextResponse.json(
      { error: "Failed to fetch models" },
      { status: 500 },
    );
  }
}
