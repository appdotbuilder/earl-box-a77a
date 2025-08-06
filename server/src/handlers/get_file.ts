
import { db } from '../db';
import { filesTable } from '../db/schema';
import { type GetFileInput, type GetFileResponse } from '../schema';
import { eq } from 'drizzle-orm';

export async function getFile(input: GetFileInput): Promise<GetFileResponse> {
    try {
        // Find file by access token
        const results = await db.select()
            .from(filesTable)
            .where(eq(filesTable.access_token, input.access_token))
            .limit(1)
            .execute();
        
        if (results.length === 0) {
            return {
                success: false,
                message: 'File not found'
            };
        }
        
        const file = results[0];
        
        return {
            success: true,
            message: 'File found',
            file: {
                filename: file.filename,
                original_name: file.original_name,
                file_path: file.file_path,
                file_size: file.file_size,
                mime_type: file.mime_type
            }
        };
    } catch (error) {
        console.error('File retrieval failed:', error);
        return {
            success: false,
            message: 'Error retrieving file'
        };
    }
}
