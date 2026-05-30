# Generative Trek Architects: Expedition Architect

> [!IMPORTANT]
> **Test Work / Prototype Disclaimer:**
> This repository is a test work and active prototype demonstrating structured expedition routing using Generative AI. It is designed for pairing and experimenting with advanced agentic LLM routing engines.

**Expedition Architect** is an AI-powered spatial blueprint generator for mountain routes and trekking expeditions. By taking a natural language description, it structures the terrain, logistics, altitude profiles, key checkpoints, and necessary equipment lists into a beautiful, cohesive day-by-day expedition dashboard.

---

## ⛰️ Core Features

- **Topographic Blueprint Generation**: Prompt the engine to construct full multiday routes instantly.
- **Structured JSON Routing**: Powered by the Gemini 3.5 Flash model with a precise schema validation pipeline (Zod & Open API 3.0 specs).
- **Two-Column Expedition Dashboard**:
  - **Sticky Overview (Left)**: Cumulative trekking footprint (distance in km), required checkpoints/villages, and a master equipment checklist.
  - **Daily Timeline (Right)**: Detailed day-by-day itinerary showing destination landmarks, specific altitudes in meters, physical difficulty metrics, key viewpoints, and targeted trail logistics/basics.
- **Cinematic Entrance Animations**: Built with GSAP (GreenSock Animation Platform) to smoothly staggering waypoints and cards as they build.
- **Ultra-Smooth Navigation**: Wrapped with Lenis smooth scrolling for a premium, high-performance web experience.

---

## 🛠️ Tech Stack & Architecture

- **Core Framework**: [Next.js 16 (App Router)](https://nextjs.org/)
- **Programming Language**: [TypeScript](https://www.typescriptlang.org/)
- **AI Core**: [Google GenAI SDK](https://github.com/google/generative-ai-js) (Model: `gemini-3.5-flash`)
- **Schema Validation**: [Zod (v3-compatible layer)](https://zod.dev/) & `zod-to-json-schema`
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
- **Animations**: [GSAP](https://gsap.com/) & [Lenis](https://lenis.darkroom.engineering/)

---

## 🚀 Getting Started

### 1. Prerequisites
Ensure you have Node.js installed and [pnpm](https://pnpm.io/) as the package manager.

### 2. Install Dependencies
Run the following command at the root of the workspace:
```bash
pnpm install
```

### 3. Setup Environment Variables
Create a `.env.local` file at the root and supply your Google Gemini API Key:
```env
GEMINI_API_KEY=your_gemini_api_key_here
```

### 4. Run Development Server
```bash
pnpm dev
```
Open [http://localhost:3000](http://localhost:3000) to view and test the application.

### 5. Production Compilation
To compile a type-safe build, run:
```bash
pnpm build
```

---

## 📂 Project Structure

```
├── app/
│   ├── api/
│   │   └── generate-route/
│   │       ├── route.ts      # Serverless route calling Google GenAI & parsing structure
│   │       └── schema.ts     # Zod schemas (WaypointSchema, ItineraryResponseSchema)
│   ├── components/
│   │   └── SmoothScroll.tsx  # Lenis smooth-scroll provider
│   ├── globals.css           # Global custom styles and Tailwind configuration
│   ├── layout.tsx            # Global layout setting styling and SmoothScroll wrapper
│   └── page.tsx              # Beautiful, interactive grid dashboard for Expedition Architect
├── tsconfig.json             # TypeScript configuration
└── package.json              # Project manifests & dependencies
```

---

## ⚠️ Notes for Evaluators
- All daily waypoint cards, viewpoints, and logistics sections utilize standard semantic HTML5.
- The route generation has a fallback state with validation failure logging to monitor raw data sent from Gemini.
- This is an experimental sandbox application constructed as a pair programming test work.
