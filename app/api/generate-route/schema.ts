import { z } from "zod/v3";

export const WaypointSchema = z.object({
  day: z.number().describe("Sequential day number."),
  location: z.string().describe("End destination for the day."),
  elevation_meters: z.number(),
  route_difficulty: z.enum(["Easy", "Moderate", "Strenuous", "Extreme"]),
  activity_summary: z.string().describe("Brief summary of the day's trek."),
  key_viewpoints: z.array(z.string()).describe("2-3 beautiful checkpoints, peaks, or scenic spots visible today."),
  logistics: z.string().describe("Basics: water availability, trail conditions, and meal stops.")
});

export const ItineraryResponseSchema = z.object({
  trip_title: z.string(),
  total_distance_km: z.number(),
  required_equipment: z.array(z.string()).describe("Master list of 5-7 essential gear items for the entire trek."),
  major_checkpoints: z.array(z.string()).describe("The main villages or required stops across the whole trip."),
  route: z.array(WaypointSchema)
});

export type ItineraryResponse = z.infer<typeof ItineraryResponseSchema>;
