// validations/organization.validation.ts
import { z } from "zod";

export const organizationValidationSchema = z.object({
  name: z.string().min(1, "Name is required"),
  industryType: z.string().optional(),
  address: z.string().optional(),
  contactEmail: z.string().email("Invalid email").optional(),
  logo: z.string().url("Invalid URL").optional(),
});
