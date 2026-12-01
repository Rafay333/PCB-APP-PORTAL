import { z } from 'zod';

export const createRegionSchema = z.object({
  name: z.string().trim().min(2).max(100),
  code: z.string().trim().min(2).max(50).optional(),
});

export const createVenueSchema = z.object({
  name: z.string().trim().min(2).max(200),
});

export const createDistrictSchema = createVenueSchema;

export type CreateRegionInput = z.infer<typeof createRegionSchema>;
export type CreateVenueInput = z.infer<typeof createVenueSchema>;
export type CreateDistrictInput = z.infer<typeof createDistrictSchema>;
