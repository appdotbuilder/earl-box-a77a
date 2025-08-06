
import { serial, text, pgTable, timestamp, integer, varchar } from 'drizzle-orm/pg-core';

export const filesTable = pgTable('files', {
  id: serial('id').primaryKey(),
  filename: varchar('filename', { length: 255 }).notNull(),
  original_name: varchar('original_name', { length: 255 }).notNull(),
  file_path: text('file_path').notNull(),
  file_size: integer('file_size').notNull(),
  mime_type: varchar('mime_type', { length: 100 }).notNull(),
  upload_date: timestamp('upload_date').defaultNow().notNull(),
  access_token: varchar('access_token', { length: 64 }).notNull().unique()
});

// TypeScript types for the table schema
export type File = typeof filesTable.$inferSelect; // For SELECT operations
export type NewFile = typeof filesTable.$inferInsert; // For INSERT operations

// Export all tables for proper query building
export const tables = { files: filesTable };
