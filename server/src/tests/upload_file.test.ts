
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { filesTable } from '../db/schema';
import { type UploadFileInput } from '../schema';
import { uploadFile } from '../handlers/upload_file';
import { eq } from 'drizzle-orm';

// Test input data
const testInput: UploadFileInput = {
    filename: 'test_image.jpg',
    original_name: 'My Photo.jpg',
    file_path: '/uploads/2024/test_image.jpg',
    file_size: 1024000, // 1MB
    mime_type: 'image/jpeg'
};

describe('uploadFile', () => {
    beforeEach(createDB);
    afterEach(resetDB);

    it('should upload file successfully', async () => {
        const result = await uploadFile(testInput);

        // Verify response structure
        expect(result.success).toBe(true);
        expect(result.message).toEqual('File uploaded successfully');
        expect(result.file_url).toBeDefined();
        expect(result.access_token).toBeDefined();
        
        // Verify access token format (64 hex characters)
        expect(result.access_token).toMatch(/^[0-9a-f]{64}$/);
        
        // Verify file URL format
        expect(result.file_url).toContain(result.access_token);
        expect(result.file_url).toMatch(/^https?:\/\/.*\/file\/[0-9a-f]{64}$/);
    });

    it('should save file metadata to database', async () => {
        const result = await uploadFile(testInput);
        
        // Ensure access token exists before using it
        expect(result.access_token).toBeDefined();
        const accessToken = result.access_token as string;

        // Query database to verify file was saved
        const files = await db.select()
            .from(filesTable)
            .where(eq(filesTable.access_token, accessToken))
            .execute();

        expect(files).toHaveLength(1);
        
        const savedFile = files[0];
        expect(savedFile.filename).toEqual('test_image.jpg');
        expect(savedFile.original_name).toEqual('My Photo.jpg');
        expect(savedFile.file_path).toEqual('/uploads/2024/test_image.jpg');
        expect(savedFile.file_size).toEqual(1024000);
        expect(savedFile.mime_type).toEqual('image/jpeg');
        expect(savedFile.access_token).toEqual(accessToken);
        expect(savedFile.upload_date).toBeInstanceOf(Date);
        expect(savedFile.id).toBeDefined();
    });

    it('should generate unique access tokens for multiple uploads', async () => {
        const input1 = { ...testInput, filename: 'file1.jpg' };
        const input2 = { ...testInput, filename: 'file2.jpg' };

        const result1 = await uploadFile(input1);
        const result2 = await uploadFile(input2);

        expect(result1.success).toBe(true);
        expect(result2.success).toBe(true);
        expect(result1.access_token).toBeDefined();
        expect(result2.access_token).toBeDefined();
        expect(result1.access_token).not.toEqual(result2.access_token);

        // Verify both files exist in database
        const allFiles = await db.select().from(filesTable).execute();
        expect(allFiles).toHaveLength(2);
        
        const tokens = allFiles.map(f => f.access_token);
        expect(tokens).toContain(result1.access_token);
        expect(tokens).toContain(result2.access_token);
    });

    it('should handle large file sizes within limit', async () => {
        const largeFileInput: UploadFileInput = {
            ...testInput,
            file_size: 200 * 1024 * 1024 // 200MB (at limit)
        };

        const result = await uploadFile(largeFileInput);

        expect(result.success).toBe(true);
        expect(result.access_token).toBeDefined();
        const accessToken = result.access_token as string;

        // Verify large file size was saved correctly
        const files = await db.select()
            .from(filesTable)
            .where(eq(filesTable.access_token, accessToken))
            .execute();

        expect(files[0].file_size).toEqual(200 * 1024 * 1024);
    });

    it('should handle various mime types', async () => {
        const pdfInput: UploadFileInput = {
            ...testInput,
            filename: 'document.pdf',
            original_name: 'Important Document.pdf',
            mime_type: 'application/pdf'
        };

        const result = await uploadFile(pdfInput);

        expect(result.success).toBe(true);
        expect(result.access_token).toBeDefined();
        const accessToken = result.access_token as string;

        const files = await db.select()
            .from(filesTable)
            .where(eq(filesTable.access_token, accessToken))
            .execute();

        expect(files[0].mime_type).toEqual('application/pdf');
        expect(files[0].filename).toEqual('document.pdf');
        expect(files[0].original_name).toEqual('Important Document.pdf');
    });
});
