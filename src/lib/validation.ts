import { z } from "zod";
import {
  ALT_MAX,
  BIO_MAX,
  COMMENT_MAX,
  DISPLAY_NAME_MAX,
  POST_MAX,
  REPORT_REASON_MAX,
} from "./limits";

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Username must be at least 3 characters")
  .max(20, "Username must be at most 20 characters")
  .regex(/^[a-z0-9_]+$/, "Use only letters, numbers and underscores");

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email"));

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be at most 128 characters");

export const registerSchema = z
  .object({
    username: usernameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const signInSchema = z.object({
  identifier: z.string().trim().toLowerCase().min(1, "Enter your email or username"),
  password: z.string().min(1, "Enter your password"),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

/** Collapse runs of 3+ newlines so posts can't be padded with blank space. */
const text = (max: number, label: string) =>
  z
    .string()
    .transform((s) => s.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim())
    .pipe(
      z
        .string()
        .max(max, `${label} must be at most ${max} characters`),
    );

export const postSchema = z.object({
  content: text(POST_MAX, "Post"),
  imageAlt: z.string().trim().max(ALT_MAX, `Alt text must be at most ${ALT_MAX} characters`).optional(),
});

export const commentSchema = z.object({
  postId: z.string().min(1),
  content: text(COMMENT_MAX, "Comment").pipe(z.string().min(1, "Comment cannot be empty")),
});

export const profileSchema = z.object({
  displayName: z.string().trim().max(DISPLAY_NAME_MAX).optional(),
  bio: z.string().trim().max(BIO_MAX, `Bio must be at most ${BIO_MAX} characters`).optional(),
});

export const reportSchema = z.object({
  target: z.enum(["POST", "COMMENT", "USER"]),
  targetId: z.string().min(1),
  reason: z.string().trim().min(3, "Tell us a little more").max(REPORT_REASON_MAX),
});

export type FieldErrors = Record<string, string[] | undefined>;

export function fieldErrors(error: z.ZodError): FieldErrors {
  return z.flattenError(error).fieldErrors as FieldErrors;
}
