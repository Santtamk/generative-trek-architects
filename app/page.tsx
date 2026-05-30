"use client";

import { useState, useRef, useEffect } from "react";
import { gsap } from "gsap";

interface Waypoint {
  day: number;
  location: string;
  elevation_meters: number;
  route_difficulty: string;
  activity_summary: string;
  key_viewpoints: string[];
  logistics: string;
}

interface Itinerary {
  trip_title: string;
  total_distance_km: number;
  required_equipment: string[];
  major_checkpoints: string[];
  route: Waypoint[];
}

const DAILY_LIMIT = 10; // Capped daily requests to preserve free tier quota

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [itinerary, setItinerary] = useState<Itinerary | null>(null);
  const [usageCount, setUsageCount] = useState(0);
  const outputRef = useRef<HTMLDivElement>(null);

  // 1. RESTORE STATE & CHECK QUOTA ON MOUNT
  useEffect(() => {
    // Restore last generated itinerary to prevent duplicate queries on refresh
    const savedItinerary = localStorage.getItem("trek_last_itinerary");
    if (savedItinerary) {
      try {
        setItinerary(JSON.parse(savedItinerary));
        // Simple instant fade in for cached local state
        setTimeout(() => {
          if (outputRef.current) {
            gsap.set(outputRef.current, { opacity: 1, y: 0 });
          }
        }, 50);
      } catch (e) {
        console.error("Failed to parse saved itinerary", e);
      }
    }

    // Load and clean daily request logs
    const checkQuota = () => {
      const logs = JSON.parse(localStorage.getItem("trek_request_logs") || "[]") as number[];
      const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
      const validLogs = logs.filter(timestamp => timestamp > oneDayAgo);
      
      localStorage.setItem("trek_request_logs", JSON.stringify(validLogs));
      setUsageCount(validLogs.length);
    };

    checkQuota();
  }, []);

  const presets = [
    {
      label: "Sandakphu Summit",
      text: "A 3-day trek from Manebhanjan to Sandakphu, moderate pacing, with viewpoints of Mount Everest.",
    },
    {
      label: "Tour du Mont Blanc",
      text: "A strenuous 5-day route on the Tour du Mont Blanc covering high altitude passes and technical glacier trails.",
    },
    {
      label: "Winter Alpine Pass",
      text: "A beginner-friendly 2-day winter trek in a snowy forest, detailing traction gear and cold-weather clothing.",
    },
  ];

  const handleGenerate = async (e?: React.FormEvent, customPrompt?: string) => {
    if (e) e.preventDefault();
    const finalPrompt = customPrompt || prompt;
    if (!finalPrompt.trim()) return;

    // Check client-side daily quota before launching API calls
    const logs = JSON.parse(localStorage.getItem("trek_request_logs") || "[]") as number[];
    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
    const validLogs = logs.filter(timestamp => timestamp > oneDayAgo);

    if (validLogs.length >= DAILY_LIMIT) {
      alert(`API QUOTA GUARD: You have created ${DAILY_LIMIT} itineraries in the last 24 hours. Daily queries are capped to protect the Gemini API free tier. Please try again tomorrow.`);
      return;
    }

    setLoading(true);
    setItinerary(null);

    try {
      const res = await fetch("/api/generate-route", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: finalPrompt }),
      });

      if (res.status === 429) {
        const errorData = await res.json();
        alert(errorData.error || "Too many requests. Please wait a minute before plotting another path.");
        return;
      }

      if (!res.ok) throw new Error("Generation failed");

      const data: Itinerary = await res.json();
      setItinerary(data);

      // Save to localStorage to avoid re-generating on page reload
      localStorage.setItem("trek_last_itinerary", JSON.stringify(data));

      // Record successful request timestamp to local logs
      const updatedLogs = [...validLogs, Date.now()];
      localStorage.setItem("trek_request_logs", JSON.stringify(updatedLogs));
      setUsageCount(updatedLogs.length);

      setTimeout(() => {
        if (outputRef.current) {
          gsap.fromTo(
            outputRef.current,
            { opacity: 0, y: 10 },
            { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }
          );
        }
      }, 50);
    } catch (err) {
      console.error(err);
      alert("Failed to generate route. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handlePresetClick = (text: string) => {
    setPrompt(text);
    handleGenerate(undefined, text);
  };

  const handleResetItinerary = () => {
    if (confirm("Reset current itinerary?")) {
      setItinerary(null);
      localStorage.removeItem("trek_last_itinerary");
    }
  };

  return (
    <main id="main-content" className="relative min-h-screen flex flex-col justify-between overflow-hidden bg-[#09090b]">
      
      {/* ⛰️ ELEGANT, QUIET TOPOGRAPHIC VECTOR BACKGROUND (Human-Designed) */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden opacity-30 select-none">
        {/* Abstract topographic contour vector lines */}
        <svg className="absolute top-[5%] right-[-10%] w-[600px] h-[600px] text-zinc-900/60" fill="none" viewBox="0 0 200 200">
          <path d="M 0 40 Q 50 20 100 40 T 200 40" stroke="currentColor" strokeWidth="0.5" />
          <path d="M 0 60 Q 40 45 90 65 T 200 55" stroke="currentColor" strokeWidth="0.5" />
          <path d="M 0 80 Q 60 55 110 85 T 200 70" stroke="currentColor" strokeWidth="0.5" />
          <path d="M 0 100 Q 30 90 80 110 T 200 95" stroke="currentColor" strokeWidth="0.5" />
          <path d="M 0 120 Q 70 105 120 135 T 200 115" stroke="currentColor" strokeWidth="0.5" />
          <path d="M 0 140 Q 50 130 100 150 T 200 135" stroke="currentColor" strokeWidth="0.5" />
          <path d="M 0 160 Q 80 145 130 170 T 200 150" stroke="currentColor" strokeWidth="0.5" />
        </svg>

        {/* Minimal Mountain Outline near the bottom-left */}
        <svg className="absolute bottom-[10%] left-[-5%] w-[450px] h-[300px] text-zinc-900/50" fill="none" viewBox="0 0 200 100">
          <path d="M 0 90 L 40 40 L 70 65 L 120 25 L 160 70 L 200 95" stroke="currentColor" strokeWidth="0.5" strokeDasharray="2 2" />
          <path d="M 20 90 L 60 55 L 90 75 L 140 35 L 200 95" stroke="currentColor" strokeWidth="0.3" />
        </svg>

        {/* Subtle, soft ambient dark gray depth */}
        <div className="absolute top-[20%] left-[20%] w-[35%] h-[35%] rounded-full bg-zinc-900/10 blur-[100px]" />
      </div>

      {/* FOREGROUND APP LAYOUT CONTAINER */}
      <div className="relative z-10 w-full max-w-3xl mx-auto px-6 py-16 md:py-24 flex-1 flex flex-col justify-between">
        
        {/* HEADER */}
        <header className="flex justify-between items-center mb-16">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-zinc-100 rounded-full" />
            <span className="text-xs font-semibold tracking-wider uppercase text-zinc-100">
              Expedition Architect
            </span>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-zinc-500 font-mono">
            <span>Quota Guard: {DAILY_LIMIT - usageCount} of {DAILY_LIMIT} left today</span>
          </div>
        </header>

        {/* CORE WORKSPACE */}
        <div className="flex-1 flex flex-col justify-center">
          
          {/* HERO TITLE */}
          <div className="mb-10 space-y-3">
            <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-zinc-100">
              Plan custom trekking routes instantly.
            </h1>
            <p className="text-zinc-400 text-sm md:text-base max-w-xl leading-relaxed">
              Provide a destination, duration, and pacing to generate a clean mountain itinerary, including altitude tracking, key checkpoints, and necessary gear loadouts.
            </p>
          </div>

          {/* INPUT DECK */}
          <div className="w-full mb-12">
            <form onSubmit={(e) => handleGenerate(e)} className="space-y-4">
              <div className="relative bg-zinc-900/40 border border-zinc-800 rounded-lg p-2 focus-within:border-zinc-700 transition-colors shadow-lg">
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="e.g., A 3-day trek to Sandakphu, moderate pacing, outlining clear views of Kanchenjunga..."
                  rows={3}
                  disabled={loading}
                  className="w-full bg-transparent border-0 outline-none focus:ring-0 text-zinc-100 placeholder-zinc-700 text-sm md:text-base resize-none px-4 py-3 leading-relaxed"
                />

                <div className="flex justify-between items-center px-4 pb-2 pt-2 border-t border-zinc-900/60">
                  <span className="text-xs text-zinc-500 font-mono">
                    Zod Validated
                  </span>
                  
                  <button
                    type="submit"
                    disabled={loading || !prompt.trim() || usageCount >= DAILY_LIMIT}
                    className="h-8 px-4 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 font-semibold text-xs rounded transition-colors disabled:opacity-20 disabled:pointer-events-none flex items-center gap-1.5 shadow-sm"
                  >
                    {loading ? (
                      <>
                        <div className="w-3 h-3 border-2 border-zinc-900/20 border-t-zinc-900 rounded-full animate-spin" />
                        Planning...
                      </>
                    ) : (
                      "Plan Route"
                    )}
                  </button>
                </div>
              </div>
            </form>

            {/* PRESETS */}
            <div className="flex flex-wrap gap-2 mt-4">
              {presets.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handlePresetClick(preset.text)}
                  disabled={loading || usageCount >= DAILY_LIMIT}
                  className="px-3 py-1.5 bg-zinc-900/40 border border-zinc-800 hover:border-zinc-650 hover:bg-zinc-900/60 text-xs text-zinc-300 hover:text-zinc-100 rounded transition-colors shadow-sm"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* LOADING INDICATOR */}
          {loading && (
            <div className="w-full py-16 flex flex-col items-center justify-center space-y-3">
              <div className="w-4 h-4 border-2 border-zinc-800 border-t-zinc-300 rounded-full animate-spin" />
              <span className="text-xs text-zinc-400 font-mono">Drafting path variables...</span>
            </div>
          )}

          {/* RENDER DYNAMIC BLUEPRINT */}
          {itinerary && (
            <div ref={outputRef} className="w-full space-y-12 mt-4 animate-clean-fade opacity-0">
              
              {/* OVERVIEW PANEL */}
              <div className="border-b border-zinc-800/80 pb-6 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                      Route Blueprint
                    </span>
                    <button
                      onClick={handleResetItinerary}
                      className="text-[10px] text-red-500 hover:text-red-400 hover:underline font-mono"
                    >
                      [Reset Log]
                    </button>
                  </div>
                  <h2 className="text-2xl font-bold text-zinc-100 mt-1">
                    {itinerary.trip_title}
                  </h2>
                </div>
                <div className="text-left md:text-right">
                  <span className="text-[10px] text-zinc-400 uppercase block font-bold tracking-wider">Total Footprint</span>
                  <span className="text-lg font-semibold text-zinc-200">{itinerary.total_distance_km} kilometers</span>
                </div>
              </div>

              {/* DASHBOARD CONTENT */}
              <div className="space-y-12">
                
                {/* WAYPOINTS & EQUIPMENT SPLIT */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  
                  {/* Checkpoints */}
                  <div className="md:col-span-1 space-y-4">
                    <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
                      Checkpoints
                    </h3>
                    <ul className="space-y-2">
                      {itinerary.major_checkpoints.map((checkpoint, idx) => (
                        <li key={idx} className="text-sm text-zinc-400 flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-zinc-700" />
                          <span className="font-medium">{checkpoint}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Master Equipment */}
                  <div className="md:col-span-2 space-y-4">
                    <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
                      Required Equipment
                    </h3>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                      {itinerary.required_equipment.map((item, idx) => (
                        <li key={idx} className="text-sm text-zinc-400 flex items-start gap-2">
                          <span className="text-zinc-600 mt-0.5 select-none">↳</span>
                          <span className="font-medium">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                </div>

                {/* TIMELINE LOG */}
                <div className="space-y-6 pt-6 border-t border-zinc-800/80">
                  <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider mb-6">
                    Daily Itinerary
                  </h3>
                  
                  <div className="space-y-6">
                    {itinerary.route.map((waypoint) => {
                      const difficultyBadge = 
                        waypoint.route_difficulty === "Extreme" ? "text-red-400 border-red-900/50 bg-red-950/30 font-semibold" :
                        waypoint.route_difficulty === "Strenuous" ? "text-amber-400 border-amber-900/50 bg-amber-950/20 font-semibold" :
                        waypoint.route_difficulty === "Moderate" ? "text-sky-400 border-sky-900/50 bg-sky-950/20 font-semibold" :
                        "text-zinc-300 border-zinc-800 bg-zinc-900/40 font-semibold";

                      return (
                        <div 
                          key={waypoint.day} 
                          className="p-6 bg-zinc-900/20 border border-zinc-800/60 rounded-lg hover:border-zinc-750 transition-colors space-y-4 shadow-sm"
                        >
                          {/* Day log header */}
                          <div className="flex flex-col sm:flex-row justify-between items-start gap-3 border-b border-zinc-900 pb-3">
                            <div className="flex items-center gap-3">
                              <span className="text-xs font-bold text-zinc-400 font-mono">
                                DAY {waypoint.day}
                              </span>
                              <h4 className="text-lg font-semibold text-zinc-100">
                                {waypoint.location}
                              </h4>
                            </div>
                            <div className="flex items-center gap-2 text-xs font-mono">
                              <span className="text-zinc-400 font-medium">{waypoint.elevation_meters}m alt</span>
                              <span className={`px-2.5 py-0.5 border rounded text-[10px] uppercase tracking-wider ${difficultyBadge}`}>
                                {waypoint.route_difficulty}
                              </span>
                            </div>
                          </div>

                          {/* Activity summary */}
                          <p className="text-sm text-zinc-200 leading-relaxed font-normal">
                            {waypoint.activity_summary}
                          </p>

                          {/* Additional fields */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-3 border-t border-zinc-900">
                            
                            {/* Viewpoints */}
                            <div className="space-y-1.5">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                                Key Viewpoints
                              </span>
                              <ul className="text-xs text-zinc-300 space-y-1">
                                {waypoint.key_viewpoints.map((view, idx) => (
                                  <li key={idx} className="flex items-center gap-2">
                                    <span className="w-1 h-1 bg-zinc-600 rounded-full" />
                                    <span>{view}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            {/* Logistics */}
                            <div className="space-y-1.5">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                                Logistics & Conditions
                              </span>
                              <p className="text-xs text-zinc-300 leading-relaxed">
                                {waypoint.logistics}
                              </p>
                            </div>

                          </div>

                        </div>
                      );
                    })}
                  </div>

                </div>

              </div>
            </div>
          )}

        </div>

        {/* FOOTER */}
        <footer className="w-full border-t border-zinc-900/60 pt-8 mt-16 text-center md:text-left text-xs text-zinc-500 font-medium">
          <p>© 2026 Expedition Architect. Designed with absolute visual clarity.</p>
        </footer>

      </div>

    </main>
  );
}
