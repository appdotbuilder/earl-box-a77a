
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { filesTable } from '../db/schema';
import { type GetFileInput } from '../schema';
import { getFile } from '../handlers/get_file';
import { eq } from 'drizzle-orm';

// Test data for file record
const testFileData = {
    filename: 'test-file-123.txt',
    original_name: 'test-document.txt',
    file_path: '/uploads/test-file-123.txt',
    file_size: 2048,
    mime_type: 'text/plain',
    access_token: 'test-access-token-abc123'
};

describe('getFile', () => {
    beforeEach(createDB);
    afterEach(resetDB);

    it('should return file data when file exists', async () => {
        // Create test file in database
        await db.insert(filesTable)
            .values(testFileData)
            .execute();

        const input: GetFileInput = {
            access_token: 'test-access-token-abc123'
        };

        const result = await getFile(input);

        expect(result.success).toBe(true);
        expect(result.message).toBe('File found');
        expect(result.file).toBeDefined();
        expect(result.file!.filename).toBe('test-file-123.txt');
        expect(result.file!.original_name).toBe('test-document.txt');
        expect(result.file!.file_path).toBe('/uploads/test-file-123.txt');
        expect(result.file!.file_size).toBe(2048);
        expect(result.file!.mime_type).toBe('text/plain');
    });

    it('should return file not found when access token does not exist', async () => {
        const input: GetFileInput = {
            access_token: 'non-existent-token'
        };

        const result = await getFile(input);

        expect(result.success).toBe(false);
        expect(result.message).toBe('File not found');
        expect(result.file).toBeUndefined();
    });

    it('should not find file with wrong access token', async () => {
        // Create test file in database
        await db.insert(filesTable)
            .values(testFileData)
            .execute();

        const input: GetFileInput = {
            access_token: 'wrong-access-token'
        };

        const result = await getFile(input);

        expect(result.success).toBe(false);
        expect(result.message).toBe('File not found');
        expect(result.file).toBeUndefined();
    });

    it('should query database correctly and only return one result', async () => {
        // Create multiple test files with different access tokens
        await db.insert(filesTable)
            .values([
                { ...testFileData, access_token: 'token-1' },
                { ...testFileData, access_token: 'token-2', filename: 'file-2.txt' }
            ])
            .execute();

        const input: GetFileInput = {
            access_token: 'token-1'
        };

        const result = await getFile(input);

        expect(result.success).toBe(true);
        expect(result.file!.filename).toBe('test-file-123.txt');

        // Verify only one file with the specific token exists in database
        const dbResults = await db.select()
            .from(filesTable)
            .where(eq(filesTable.access_token, 'token-1'))
            .execute();

        expect(dbResults).toHaveLength(1);
        expect(dbResults[0].filename).toBe('test-file-123.txt');
    });
});
