
import { db } from '../db';
import { filesTable } from '../db/schema';
import { type UploadFileInput, type UploadFileResponse } from '../schema';
import { randomBytes } from 'crypto';
import type { Context } from '../index';

export async function uploadFile(input: UploadFileInput, ctx: Context): Promise<UploadFileResponse> {
    try {
        // Generate unique access token
        const accessToken = randomBytes(32).toString('hex');
        
        // Insert file record into database
        const result = await db.insert(filesTable)
            .values({
                filename: input.filename,
                original_name: input.original_name,
                file_path: input.file_path,
                file_size: input.file_size,
                mime_type: input.mime_type,
                access_token: accessToken
            })
            .returning()
            .execute();

        // Generate file URL dynamically based on request context
        const baseUrl = ctx.req.headers['x-forwarded-proto'] === 'https' ? `https://${ctx.req.headers.host}` : `http://${ctx.req.headers.host}`;
        const fileUrl = `${baseUrl}/file/${accessToken}`;
        
        return {
            success: true,
            message: 'File uploaded successfully',
            file_url: fileUrl,
            access_token: accessToken
        };
    } catch (error) {
        console.error('File upload failed:', error);
        return {
            success: false,
            message: 'Failed to upload file'
        };
    }
}
