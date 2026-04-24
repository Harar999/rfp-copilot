'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Upload, X, File, Check, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatFileSize } from '@/lib/utils';

interface FileUploaderProps {
  projectId: string;
  onUploadComplete: (uploadedFiles: UploadedFile[]) => void;
  maxFiles?: number;
  maxSizeMB?: number;
  allowedTypes?: string[];
}

export interface UploadedFile {
  name: string;
  size: number;
  type: string;
  url: string;
}

interface FileWithProgress {
  file: File;
  id: string;
  progress: number;
  status: 'pending' | 'uploading' | 'complete' | 'error';
  error?: string;
}

export function FileUploader({
  projectId,
  onUploadComplete,
  maxFiles = 5,
  maxSizeMB = 50,
  allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/msword'],
}: FileUploaderProps) {
  const [files, setFiles] = useState<FileWithProgress[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;

    const newFiles = Array.from(e.target.files);

    // Check if adding these would exceed the max files limit
    if (files.length + newFiles.length > maxFiles) {
      toast({
        title: "Too many files",
        description: `You can upload a maximum of ${maxFiles} files at once.`,
        variant: "destructive"
      });
      return;
    }

    // Validate file types and sizes
    const invalidFiles = newFiles.filter(file => !allowedTypes.includes(file.type));
    if (invalidFiles.length > 0) {
      toast({
        title: "Invalid file type",
        description: `Only PDF and Microsoft Word documents are accepted.`,
        variant: "destructive"
      });
      return;
    }

    const oversizedFiles = newFiles.filter(file => file.size > maxSizeMB * 1024 * 1024);
    if (oversizedFiles.length > 0) {
      toast({
        title: "File too large",
        description: `Files must be smaller than ${maxSizeMB}MB.`,
        variant: "destructive"
      });
      return;
    }

    // Add files to state with progress tracking
    const filesWithProgress: FileWithProgress[] = newFiles.map(file => ({
      file,
      id: Math.random().toString(36).substring(2),
      progress: 0,
      status: 'pending',
    }));

    setFiles(prev => [...prev, ...filesWithProgress]);

    // Reset the file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(file => file.id !== id));
  };

  const uploadFiles = async () => {
    if (files.length === 0 || files.every(f => f.status === 'complete')) return;

    const pendingFiles = files.filter(f => f.status === 'pending');
    if (pendingFiles.length === 0) return;

    setUploading(true);
    const uploadedFiles: UploadedFile[] = [];

    try {
      await Promise.all(pendingFiles.map(async (fileWithProgress) => {
        const { file, id } = fileWithProgress;

        // Update status to uploading
        setFiles(prev =>
          prev.map(f => f.id === id ? { ...f, status: 'uploading' } : f)
        );

        // Create FormData for the upload
        const formData = new FormData();
        formData.append('file', file);
        formData.append('projectId', projectId);

        try {
          // Use native fetch with progress monitoring via XMLHttpRequest
          const xhr = new XMLHttpRequest();

          // Set up progress tracking
          xhr.upload.onprogress = (event) => {
            if (event.lengthComputable) {
              const progress = Math.round((event.loaded / event.total) * 100);
              setFiles(prev =>
                prev.map(f => f.id === id ? { ...f, progress } : f)
              );
            }
          };

          // Create a promise to handle the XHR request
          const uploadPromise = new Promise<UploadedFile>((resolve, reject) => {
            xhr.open('POST', '/api/upload');

            xhr.onload = () => {
              if (xhr.status >= 200 && xhr.status < 300) {
                const response = JSON.parse(xhr.responseText);
                resolve(response);
              } else {
                reject(new Error(`Upload failed with status ${xhr.status}`));
              }
            };

            xhr.onerror = () => reject(new Error('Network error during upload'));
            xhr.send(formData);
          });

          // Wait for upload to complete
          const uploadedFile = await uploadPromise;

          // Update file status to complete
          setFiles(prev =>
            prev.map(f => f.id === id ? { ...f, status: 'complete', progress: 100 } : f)
          );

          // Add to list of successfully uploaded files
          uploadedFiles.push(uploadedFile);

        } catch (error) {
          console.error('Error uploading file:', error);
          // Update file status to error
          setFiles(prev =>
            prev.map(f => f.id === id ? {
              ...f,
              status: 'error',
              error: error.message || 'Upload failed'
            } : f)
          );
        }
      }));

      // Notify parent component of successfully uploaded files
      if (uploadedFiles.length > 0) {
        onUploadComplete(uploadedFiles);

        // Show success toast
        toast({
          title: "Files uploaded",
          description: `Successfully uploaded ${uploadedFiles.length} file(s)`,
          variant: "default"
        });
      }
    } finally {
      setUploading(false);
    }
  };

  const getFileIcon = (fileType: string) => {
    return <File className="h-5 w-5 text-blue-500" />;
  };

  return (
    <div className="space-y-4">
      <div
        className={`border-2 border-dashed rounded-lg p-6 transition-colors ${
          uploading ? 'bg-gray-50 cursor-not-allowed' : 'hover:bg-gray-50 cursor-pointer'
        }`}
        onClick={() => !uploading && fileInputRef.current?.click()}
      >
        <div className="flex flex-col items-center justify-center text-center">
          <Upload className="h-10 w-10 text-gray-400 mb-2" />
          <h3 className="font-medium text-gray-900">Upload RFP Documents</h3>
          <p className="text-sm text-gray-500 mt-1">
            Drag and drop or click to browse
          </p>
          <p className="text-xs text-gray-400 mt-1">
            PDF or Word documents up to {maxSizeMB}MB
          </p>
          {files.length === 0 && (
            <Button variant="outline" size="sm" className="mt-4" onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}>
              Select Files
            </Button>
          )}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.doc,.docx"
          className="hidden"
          onChange={handleFileChange}
          disabled={uploading}
        />
      </div>

      {files.length > 0 && (
        <div className="space-y-4">
          <div className="rounded-md border bg-background">
            <ul className="divide-y">
              {files.map((file) => (
                <li key={file.id} className="p-3 flex items-center gap-3">
                  {getFileIcon(file.file.type)}
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start">
                      <p className="text-sm font-medium truncate">
                        {file.file.name}
                      </p>
                      {file.status !== 'uploading' && !uploading && (
                        <button
                          onClick={() => removeFile(file.id)}
                          className="ml-2 text-gray-400 hover:text-gray-500"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs text-gray-500">
                        {formatFileSize(file.file.size)}
                      </p>
                      {file.status === 'uploading' && (
                        <span className="text-xs text-blue-600">
                          {file.progress}%
                        </span>
                      )}
                      {file.status === 'complete' && (
                        <span className="text-xs text-green-600 flex items-center gap-1">
                          <Check className="h-3 w-3" />
                          Uploaded
                        </span>
                      )}
                      {file.status === 'error' && (
                        <span className="text-xs text-red-600 flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          {file.error}
                        </span>
                      )}
                    </div>
                    {file.status === 'uploading' && (
                      <div className="w-full bg-gray-200 rounded-full h-1.5 mt-1.5">
                        <div
                          className="bg-blue-600 h-1.5 rounded-full"
                          style={{ width: `${file.progress}%` }}
                        ></div>
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex justify-between items-center">
            <Button
              variant="outline"
              onClick={(e) => {
                e.preventDefault();
                fileInputRef.current?.click();
              }}
              disabled={uploading || files.length >= maxFiles}
            >
              Add More
            </Button>
            <Button
              onClick={uploadFiles}
              disabled={uploading || files.length === 0 || files.every(f => f.status === 'complete')}
            >
              {uploading ? 'Uploading...' : 'Upload Files'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
