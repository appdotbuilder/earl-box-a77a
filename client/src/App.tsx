
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Copy, Upload, File, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { trpc } from '@/utils/trpc';
import { useState, useEffect, useCallback, useRef } from 'react';
import type { UploadFileInput, UploadFileResponse, FileCountResponse } from '../../server/src/schema';

function App() {
  const [fileCount, setFileCount] = useState<number>(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadResult, setUploadResult] = useState<UploadFileResponse | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadFileCount = useCallback(async () => {
    try {
      const result: FileCountResponse = await trpc.getFileCount.query();
      setFileCount(result.total_files);
    } catch (error) {
      console.error('Failed to load file count:', error);
    }
  }, []);

  useEffect(() => {
    loadFileCount();
  }, [loadFileCount]);

  const handleFileSelect = (file: File) => {
    // Check file size limit (200MB)
    const maxSize = 200 * 1024 * 1024;
    if (file.size > maxSize) {
      setUploadResult({
        success: false,
        message: 'File size exceeds 200MB limit'
      });
      return;
    }
    
    setSelectedFile(file);
    setUploadResult(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const simulateProgress = () => {
    setUploadProgress(0);
    const interval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 95) {
          clearInterval(interval);
          return 95;
        }
        return prev + Math.random() * 15;
      });
    }, 100);
    return interval;
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setUploadResult(null);
    
    // Start progress simulation
    const progressInterval = simulateProgress();

    try {
      const uploadInput: UploadFileInput = {
        filename: `${Date.now()}_${selectedFile.name}`,
        original_name: selectedFile.name,
        file_path: `/uploads/${Date.now()}_${selectedFile.name}`,
        file_size: selectedFile.size,
        mime_type: selectedFile.type || 'application/octet-stream'
      };

      const result: UploadFileResponse = await trpc.uploadFile.mutate(uploadInput);
      
      // Complete progress
      clearInterval(progressInterval);
      setUploadProgress(100);
      
      setUploadResult(result);
      
      if (result.success) {
        // Refresh file count
        await loadFileCount();
        // Clear selected file
        setSelectedFile(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    } catch (error) {
      clearInterval(progressInterval);
      setUploadResult({
        success: false,
        message: 'Upload failed. Please try again.'
      });
      console.error('Upload failed:', error);
    } finally {
      setIsUploading(false);
      setTimeout(() => {
        setUploadProgress(0);
      }, 1000);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex flex-col">
      <div className="flex-1 container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">📦 Earl Box</h1>
          <p className="text-gray-600 text-lg">Simple & secure file sharing</p>
        </div>

        {/* Stats */}
        <div className="flex justify-center mb-8">
          <Badge variant="secondary" className="text-lg px-4 py-2">
            📊 {fileCount} files uploaded to the system
          </Badge>
        </div>

        {/* Upload Card */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Upload File
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Drag & Drop Area */}
            <div
              className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                dragActive
                  ? 'border-blue-400 bg-blue-50'
                  : 'border-gray-300 hover:border-gray-400'
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <div className="space-y-4">
                <File className="h-12 w-12 mx-auto text-gray-400" />
                <div>
                  <p className="text-lg font-medium text-gray-700">
                    Drag & drop your file here
                  </p>
                  <p className="text-gray-500">or click to browse</p>
                </div>
                <Input
                  ref={fileInputRef}
                  type="file"
                  onChange={handleFileChange}
                  className="max-w-xs mx-auto"
                />
                <p className="text-sm text-gray-400">Maximum file size: 200MB</p>
              </div>
            </div>

            {/* Selected File Info */}
            {selectedFile && (
              <Alert>
                <File className="h-4 w-4" />
                <AlertDescription>
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-medium">{selectedFile.name}</p>
                      <p className="text-sm text-gray-600">
                        {formatFileSize(selectedFile.size)} • {selectedFile.type || 'Unknown type'}
                      </p>
                    </div>
                  </div>
                </AlertDescription>
              </Alert>
            )}

            {/* Upload Progress */}
            {isUploading && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Uploading...</span>
                  <span>{Math.round(uploadProgress)}%</span>
                </div>
                <Progress value={uploadProgress} className="h-2" />
              </div>
            )}

            {/* Upload Button */}
            <Button
              onClick={handleUpload}
              disabled={!selectedFile || isUploading}
              className="w-full"
              size="lg"
            >
              {isUploading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Upload File
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Upload Result */}
        {uploadResult && (
          <Card className="mb-6">
            <CardContent className="pt-6">
              {uploadResult.success ? (
                <Alert className="border-green-200 bg-green-50">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <AlertDescription>
                    <div className="space-y-3">
                      <p className="text-green-800 font-medium">
                        ✅ {uploadResult.message}
                      </p>
                      {uploadResult.file_url && (
                        <div className="space-y-2">
                          <p className="text-sm text-green-700">
                            Your file is ready! Share this link:
                          </p>
                          <div className="flex gap-2">
                            <Input
                              value={uploadResult.file_url}
                              readOnly
                              className="font-mono text-sm"
                            />
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => copyToClipboard(uploadResult.file_url!)}
                            >
                              <Copy className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </AlertDescription>
                </Alert>
              ) : (
                <Alert variant="destructive">
                  <XCircle className="h-4 w-4" />
                  <AlertDescription>
                    <p className="font-medium">❌ {uploadResult.message}</p>
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        )}

        {/* Info Card */}
        <Card>
          <CardContent className="pt-6">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <div className="space-y-2">
                  <p className="font-medium">📋 How it works:</p>
                  <ul className="text-sm space-y-1 ml-4">
                    <li>• Upload any file up to 200MB</li>
                    <li>• Get a unique shareable link instantly</li>
                    <li>• Files are stored securely and persistently</li>
                    <li>• No registration required</li>
                  </ul>
                </div>
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-4">
        <div className="container mx-auto px-4 text-center">
          <p className="text-gray-600">
            Created by <span className="font-medium text-gray-900">Earl Store</span>❤️
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
