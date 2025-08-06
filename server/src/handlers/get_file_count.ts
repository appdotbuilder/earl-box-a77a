
import { db } from '../db';
import { filesTable } from '../db/schema';
import { count } from 'drizzle-orm';
import { type FileCountResponse } from '../schema';

export async function getFileCount(): Promise<FileCountResponse> {
  try {
    // Query to count total files in the database
    const result = await db.select({ count: count() })
      .from(filesTable)
      .execute();
    
    // Extract count from result, default to 0 if no result
    const totalFiles = result[0]?.count || 0;
    
    return {
      total_files: totalFiles
    };
  } catch (error) {
    console.error('Failed to get file count:', error);
    throw error;
  }
}
