import { z } from "zod";
import { isValidPhoneNumberWithCode } from "../utils/phone-number-validation.js";

export const userValidationSchema = z
  .object({
    username: z
      .string({ required_error: "Username is required" })
      .min(3, "Username must be at least 3 characters"),
    email: z
      .string({ required_error: "Email is required" })
      .email("Invalid email format"),
    firstName: z
      .string({ required_error: "First name is required" })
      .min(2, "First name must be at least 2 characters"),
    lastName: z
      .string({ required_error: "Last name is required" })
      .min(2, "Last name must be at least 2 characters"),
    countryCode: z
      .string()
      .startsWith("+")
      .min(2, { message: "Country code must be at least 2 characters" })
      .max(5, { message: "Country code must be a maximum of 5 characters" }),

    phoneNumber: z.string().min(1, { message: "Phone number is required" }),
    password: z
      .string({ required_error: "Password is required" })
      .min(8, "Password must be at least 8 characters long")
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]+$/,
        "Password must include uppercase, lowercase, number, and special character"
      ),
  })
  .refine(
    (data) => {
      // Validate phone number using country code
      return isValidPhoneNumberWithCode(data.countryCode, data.phoneNumber);
    },
    {
      message: "Invalid phone number for the provided country code",
      path: ["phoneNumber"],
    }
  );
