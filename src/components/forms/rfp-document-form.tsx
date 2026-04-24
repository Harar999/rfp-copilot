'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { rfpDocumentSchema } from '@/app/api/actions/rfp-documents';
import { type RfpDocument, type Project } from '@/types/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { createRfpDocument, updateRfpDocument } from '@/app/api/actions/rfp-documents';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { Loader2, FileUp, File } from 'lucide-react';

export type RfpDocumentFormValues = {
  name: string;
  document_type?: 'rfp' | 'rfq' | 'rfi' | 'addendum' | 'q_and_a' | 'other';
  project_id: string;
};

interface RfpDocumentFormProps {
  project: Project;
  document?: RfpDocument;
  onSuccess?: (document: RfpDocument) => void;
}

export function RfpDocumentForm({ project, document, onSuccess }: RfpDocumentFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    reset,
    watch,
  } = useForm<RfpDocumentFormValues>({
    resolver: zodResolver(rfpDocumentSchema),
    defaultValues: document ? {
      name: document.name,
      document_type: document.document_type || undefined,
      project_id: document.project_id,
    } : {
      name: '',
      document_type: 'rfp',
      project_id: project.id,
    },
  });

  const documentTypeOptions = [
    { value: 'rfp', label: 'Request for Proposal (RFP)' },
    { value: 'rfq', label: 'Request for Quote (RFQ)' },
    { value: 'rfi', label: 'Request for Information (RFI)' },
    { value: 'addendum', label: 'Addendum' },
    { value: 'q_and_a', label: 'Q&A Document' },
    { value: 'other', label: 'Other' },
  ];

  // Handle file change
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];

      // Validate file type
      const allowedTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/plain',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      ];

      if (!allowedTypes.includes(selectedFile.type)) {
        setFileError('Invalid file type. Please upload a PDF, Word, Excel or text document.');
        setFile(null);
        return;
      }

      // Validate file size (max 20MB)
      if (selectedFile.size > 20 * 1024 * 1024) {
        setFileError('File is too large. Maximum file size is 20MB.');
        setFile(null);
        return;
      }

      setFile(selectedFile);
      setFileError(null);

      // Auto-populate name from filename if empty
      const currentName = watch('name');
      if (!currentName) {
        const fileName = selectedFile.name.replace(/\.[^/.]+$/, ""); // Remove extension
        setValue('name', fileName);
      }
    }
  };

  async function onSubmit(data: RfpDocumentFormValues) {
    try {
      setIsSubmitting(true);

      // If updating document metadata only
      if (document) {
        const result = await updateRfpDocument(document.id, {
          name: data.name,
          document_type: data.document_type,
        });

        if (result.success) {
          toast({
            title: 'Document updated',
            description: `Successfully updated document "${result.data.name}"`,
            variant: 'default',
          });

          if (onSuccess) {
            onSuccess(result.data);
          } else {
            router.push(`/app/projects/${project.id}`);
          }
        } else {
          throw new Error(result.error?.message || 'Something went wrong');
        }
        return;
      }

      // If creating new document, file is required
      if (!file) {
        setFileError('Please select a file to upload');
        return;
      }

      const result = await createRfpDocument(data, file);

      if (result.success) {
        toast({
          title: 'Document uploaded',
          description: `Successfully uploaded "${result.data.name}"`,
          variant: 'default',
        });

        if (onSuccess) {
          onSuccess(result.data);
        } else {
          router.push(`/app/projects/${project.id}`);
        }

        // Reset form
        reset();
        setFile(null);
      } else {
        throw new Error(result.error?.message || 'Something went wrong');
      }
    } catch (error) {
      console.error('Form submission error:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to save document. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="space-y-4">
        <div>
          <label htmlFor="name" className="block text-sm font-medium mb-1">
            Document Name *
          </label>
          <Input
            id="name"
            placeholder="Enter document name"
            {...register('name')}
            className={errors.name ? 'border-red-500' : ''}
          />
          {errors.name && (
            <p className="text-red-500 text-sm mt-1">{errors.name.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="document_type" className="block text-sm font-medium mb-1">
            Document Type
          </label>
          <Select
            defaultValue={document?.document_type || 'rfp'}
            onValueChange={(value) => setValue('document_type', value as any)}
          >
            <SelectTrigger className={errors.document_type ? 'border-red-500' : ''}>
              <SelectValue placeholder="Select document type" />
            </SelectTrigger>
            <SelectContent>
              {documentTypeOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.document_type && (
            <p className="text-red-500 text-sm mt-1">{errors.document_type.message}</p>
          )}
        </div>

        <input type="hidden" {...register('project_id')} />

        {/* Only show file upload when creating a new document */}
        {!document && (
          <div>
            <label htmlFor="file" className="block text-sm font-medium mb-1">
              Upload Document *
            </label>
            <div className={`border-2 border-dashed rounded-md p-6 ${fileError ? 'border-red-500' : 'border-gray-300'}`}>
              {file ? (
                <div className="flex items-center gap-2">
                  <File className="h-5 w-5 text-blue-500" />
                  <span className="text-sm font-medium">{file.name}</span>
                  <span className="text-xs text-gray-500">({(file.size / 1024 / 1024).toFixed(2)} MB)</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => { setFile(null); setFileError(null); }}
                    className="ml-auto"
                  >
                    Change
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-4">
                  <FileUp className="h-10 w-10 text-gray-400 mb-2" />
                  <p className="text-sm font-medium mb-1">Drag and drop or click to upload</p>
                  <p className="text-xs text-gray-500">PDF, Word, Excel or text documents up to 20MB</p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() => document.getElementById('file-upload')?.click()}
                  >
                    Select File
                  </Button>
                </div>
              )}
              <input
                id="file-upload"
                type="file"
                onChange={handleFileChange}
                accept=".pdf,.doc,.docx,.txt,.xls,.xlsx"
                className="hidden"
              />
            </div>
            {fileError && (
              <p className="text-red-500 text-sm mt-1">{fileError}</p>
            )}
          </div>
        )}
      </div>

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {document ? 'Update Document' : 'Upload Document'}
        </Button>
      </div>
    </form>
  );
}
