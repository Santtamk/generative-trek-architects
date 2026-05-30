import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { zodToJsonSchema } from "zod-to-json-schema";
import { ItineraryResponseSchema } from "./schema";

const ai = new GoogleGenAI({});

// 🧠 IN-MEMORY RESPONSE CACHE (Reduces API calls to exactly zero for identical prompts)
const responseCache = new Map<string, any>();
const MAX_CACHE_SIZE = 100;

// 🛡️ IN-MEMORY RATE LIMITER (Protects free tier API quota from spam/abuse)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const LIMIT_WINDOW_MS = 60 * 1000; // 1 minute window
const MAX_REQUESTS_PER_WINDOW = 5; // Max 5 requests per minute per IP

function cleanRateLimitMap() {
  const now = Date.now();
  for (const [key, value] of rateLimitMap.entries()) {
    if (now > value.resetTime) {
      rateLimitMap.delete(key);
    }
  }
}

export async function POST(req: Request) {
  try {
    const { prompt } = await req.json();

    if (!prompt) {
      return NextResponse.json(
        { error: "A prompt is required." },
        { status: 400 },
      );
    }

    const normalizedPrompt = prompt.trim().toLowerCase();

    // 1. RATE LIMITING CHECK
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "anonymous-client";
    const now = Date.now();
    
    cleanRateLimitMap(); // Periodically clean expired keys
    
    const rateLimit = rateLimitMap.get(ip);
    
    if (!rateLimit) {
      rateLimitMap.set(ip, {
        count: 1,
        resetTime: now + LIMIT_WINDOW_MS,
      });
    } else {
      if (now > rateLimit.resetTime) {
        // Reset window
        rateLimit.count = 1;
        rateLimit.resetTime = now + LIMIT_WINDOW_MS;
      } else {
        // Check limit
        if (rateLimit.count >= MAX_REQUESTS_PER_WINDOW) {
          const secondsLeft = Math.ceil((rateLimit.resetTime - now) / 1000);
          return NextResponse.json(
            { 
              error: `Rate limit exceeded. Please wait ${secondsLeft} seconds.`,
              rateLimited: true 
            },
            { 
              status: 429,
              headers: { "Retry-After": String(secondsLeft) }
            }
          );
        }
        rateLimit.count += 1;
      }
    }

    // 2. CACHE CHECK
    if (responseCache.has(normalizedPrompt)) {
      console.log(`[CACHE HIT] Serving cached blueprint for: "${prompt}"`);
      const cachedData = responseCache.get(normalizedPrompt);
      return NextResponse.json(cachedData, {
        headers: { "X-Cache": "HIT" }
      });
    }

    // 3. Convert our Zod schema cleanly by stripping metadata
    const jsonSchema = zodToJsonSchema(ItineraryResponseSchema, {
      target: "openApi3",
    });

    console.log(`[API CALL] Querying Gemini for: "${prompt}"`);
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `You are an expert expedition routing architect. Based on the following user request, generate a detailed daily itinerary. 
      
      User Request: ${prompt}
      
      Ensure the difficulty levels and gear notes are highly realistic for the terrain.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: jsonSchema,
      },
    });

    const rawText = response.text;

    if (!rawText) {
      throw new Error("No text returned from Gemini.");
    }

    const unvalidatedData = JSON.parse(rawText);

    // 🛑 Zod schema validation
    const validationResult = ItineraryResponseSchema.safeParse(unvalidatedData);

    if (!validationResult.success) {
      console.error("Zod Validation Failed!");
      console.error(validationResult.error.format());
      console.log("Raw Data Gemini Sent:", unvalidatedData);

      return NextResponse.json(
        {
          error: "AI generated malformed data.",
          details: validationResult.error.format(),
        },
        { status: 422 },
      );
    }

    // 4. SAVE TO CACHE (Maintain FIFO size bounds)
    if (responseCache.size >= MAX_CACHE_SIZE) {
      const firstKey = responseCache.keys().next().value;
      if (firstKey) responseCache.delete(firstKey);
    }
    responseCache.set(normalizedPrompt, validationResult.data);

    // Return strictly validated data
    return NextResponse.json(validationResult.data, {
      headers: { "X-Cache": "MISS" }
    });
  } catch (error) {
    console.error("Route Generation Error:", error);
    return NextResponse.json(
      { error: "Failed to generate the route architecture." },
      { status: 500 },
    );
  }
}
