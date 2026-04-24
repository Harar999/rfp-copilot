import { NextRequest, NextResponse } from 'next/server';
import { supabase, storage } from '@/lib/supabase/client';
import { auth } from '@clerk/nextjs';
import { getProject } from '@/app/api/actions/projects';
import { createRfpDocumentRecord } from '@/app/api/actions/rfp-documents';

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const { userId } = auth();
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Parse the multipart form data
    const formData = await request.formData();

    // Extract file and project ID
    const file = formData.get('file') as File;
    const projectId = formData.get('projectId') as string;

    if (!file) {
      return NextResponse.json(
        { error: 'File is required' },
        { status: 400 }
      );
    }

    if (!projectId) {
      return NextResponse.json(
        { error: 'Project ID is required' },
        { status: 400 }
      );
    }

    // Verify user has access to this project
    const project = await getProject(projectId);
    if (!project) {
      return NextResponse.json(
        { error: 'Project not found or you do not have access' },
        { status: 403 }
      );
    }

    // Validate file type
    const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/msword'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Invalid file type. Only PDF and Word documents are allowed.' },
        { status: 400 }
      );
    }

    // Validate file size (50MB max)
    const maxSize = 50 * 1024 * 1024; // 50MB in bytes
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: `File too large. Maximum size is 50MB.` },
        { status: 400 }
      );
    }

    // Generate a unique file name to prevent collisions
    const fileExtension = file.name.split('.').pop() || '';
    const uniqueFileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExtension}`;
    const filePath = `${projectId}/${uniqueFileName}`;

    // Get bucket name from environment variable or use default
    const bucketName = process.env.NEXT_PUBLIC_RFP_DOCUMENTS_BUCKET || 'rfp-documents';

    // Upload the file to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase
      .storage
      .from(bucketName)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      console.error('Error uploading file to storage:', uploadError);
      return NextResponse.json(
        { error: `Failed to upload file: ${uploadError.message}` },
        { status: 500 }
      );
    }

    // Get the public URL
    const { data: urlData } = supabase
      .storage
      .from(bucketName)
      .getPublicUrl(filePath);

    const fileUrl = urlData.publicUrl;

    // Create a document record in the database
    const documentRecord = await createRfpDocumentRecord({
      name: file.name,
      document_type: file.type.includes('pdf') ? 'rfp' : 'other', // Simple type detection
      project_id: projectId,
      file_url: fileUrl,
      file_type: file.type,
      file_size_bytes: file.size,
      uploader_id: userId,
    });

    if (!documentRecord.success) {
      // If there's an error creating the record, attempt to delete the uploaded file
      await supabase.storage.from(bucketName).remove([filePath]);

      return NextResponse.json(
        { error: documentRecord.error?.message || 'Failed to create document record' },
        { status: 500 }
      );
    }

    // Return success with file information
    return NextResponse.json({
      name: file.name,
      size: file.size,
      type: file.type,
      url: fileUrl,
      id: documentRecord.data.id,
      status: 'unprocessed'
    }, { status: 200 });

  } catch (error) {
    console.error('Error processing upload:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
