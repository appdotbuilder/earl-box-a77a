
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { filesTable } from '../db/schema';
import { getFileCount } from '../handlers/get_file_count';

describe('getFileCount', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return zero when no files exist', async () => {
    const result = await getFileCount();
    
    expect(result.total_files).toBe(0);
  });

  it('should return correct count with one file', async () => {
    // Insert a test file
    await db.insert(filesTable).values({
      filename: 'test-file.txt',
      original_name: 'test file.txt',
      file_path: '/uploads/test-file.txt',
      file_size: 1024,
      mime_type: 'text/plain',
      access_token: 'token123'
    }).execute();

    const result = await getFileCount();
    
    expect(result.total_files).toBe(1);
  });

  it('should return correct count with multiple files', async () => {
    // Insert multiple test files
    await db.insert(filesTable).values([
      {
        filename: 'file1.txt',
        original_name: 'file1.txt',
        file_path: '/uploads/file1.txt',
        file_size: 1024,
        mime_type: 'text/plain',
        access_token: 'token1'
      },
      {
        filename: 'file2.jpg',
        original_name: 'file2.jpg',
        file_path: '/uploads/file2.jpg',
        file_size: 2048,
        mime_type: 'image/jpeg',
        access_token: 'token2'
      },
      {
        filename: 'file3.pdf',
        original_name: 'file3.pdf',
        file_path: '/uploads/file3.pdf',
        file_size: 4096,
        mime_type: 'application/pdf',
        access_token: 'token3'
      }
    ]).execute();

    const result = await getFileCount();
    
    expect(result.total_files).toBe(3);
  });

  it('should return correct count after files are added incrementally', async () => {
    // Start with zero
    let result = await getFileCount();
    expect(result.total_files).toBe(0);

    // Add first file
    await db.insert(filesTable).values({
      filename: 'first.txt',
      original_name: 'first.txt',
      file_path: '/uploads/first.txt',
      file_size: 500,
      mime_type: 'text/plain',
      access_token: 'token_first'
    }).execute();

    result = await getFileCount();
    expect(result.total_files).toBe(1);

    // Add second file
    await db.insert(filesTable).values({
      filename: 'second.txt',
      original_name: 'second.txt',
      file_path: '/uploads/second.txt',
      file_size: 750,
      mime_type: 'text/plain',
      access_token: 'token_second'
    }).execute();

    result = await getFileCount();
    expect(result.total_files).toBe(2);
  });

  it('should handle large file counts correctly', async () => {
    // Insert many files at once
    const testFiles = [];
    for (let i = 0; i < 50; i++) {
      testFiles.push({
        filename: `file${i}.txt`,
        original_name: `file${i}.txt`,
        file_path: `/uploads/file${i}.txt`,
        file_size: 1000 + i,
        mime_type: 'text/plain',
        access_token: `token${i}`
      });
    }

    await db.insert(filesTable).values(testFiles).execute();

    const result = await getFileCount();
    
    expect(result.total_files).toBe(50);
  });
});
