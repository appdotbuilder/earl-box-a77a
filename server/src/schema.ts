
import { z } from 'zod';

// Database configuration - Replace with your actual PostgreSQL connection string
// Note: The database connection is currently configured in server/src/db/index.ts
// To use this configuration, update db/index.ts to import DATABASE_URL from this file
// instead of reading from process.env['APP_DATABASE_URL']
export const DATABASE_URL = "your_connection_string_here";

// File schema for database representation
export const fileSchema = z.object({
  id: z.number(),
  filename: z.string(),
  original_name: z.string(),
  file_path: z.string(),
  file_size: z.number().int(),
  mime_type: z.string(),
  upload_date: z.coerce.date(),
  access_token: z.string()
});

export type File = z.infer<typeof fileSchema>;

// Input schema for file upload
export const uploadFileInputSchema = z.object({
  filename: z.string(),
  original_name: z.string(),
  file_path: z.string(),
  file_size: z.number().int().max(200 * 1024 * 1024), // 200MB limit
  mime_type: z.string()
});

export type UploadFileInput = z.infer<typeof uploadFileInputSchema>;

// Response schema for file upload
export const uploadFileResponseSchema = z.object({
  success: z.boolean(),
  message: z.string(),
  file_url: z.string().optional(),
  access_token: z.string().optional()
});

export type UploadFileResponse = z.infer<typeof uploadFileResponseSchema>;

// Input schema for file access
export const getFileInputSchema = z.object({
  access_token: z.string()
});

export type GetFileInput = z.infer<typeof getFileInputSchema>;

// Response schema for file access
export const getFileResponseSchema = z.object({
  success: z.boolean(),
  message: z.string(),
  file: z.object({
    filename: z.string(),
    original_name: z.string(),
    file_path: z.string(),
    file_size: z.number(),
    mime_type: z.string()
  }).optional()
});

export type GetFileResponse = z.infer<typeof getFileResponseSchema>;

// Response schema for file count
export const fileCountResponseSchema = z.object({
  total_files: z.number().int()
});

export type FileCountResponse = z.infer<typeof fileCountResponseSchema>;
