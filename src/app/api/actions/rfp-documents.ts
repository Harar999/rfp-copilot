'use server';

import { revalidatePath } from 'next/cache';
import { supabase, storage } from '@/lib/supabase/client';
import { z } from 'zod';
import { auth } from '@clerk/nextjs';
import { getProject } from './projects';
import { type RfpDocument } from '@/types/supabase';

// Zod schema for RFP document creation and updates
export const rfpDocumentSchema = z.object({
  name: z.string().min(3, "Document name must be at least 3 characters").max(100),
  document_type: z.enum(['rfp', 'rfq', 'rfi', 'addendum', 'q_and_a', 'other']).optional(),
  project_id: z.string().uuid("Invalid project ID"),
});

type RfpDocumentFormData = z.infer<typeof rfpDocumentSchema>;

/**
 * Get all RFP documents for a project
 */
export async function getRfpDocuments(projectId: string) {
  // Verify user has access to the project
  const project = await getProject(projectId);
  if (!project) {
    throw new Error('Project not found or you do not have access');
  }

  const { data, error } = await supabase
    .from('rfp_documents')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching RFP documents:', error);
    throw new Error('Failed to fetch RFP documents');
  }

  return data as RfpDocument[];
}

/**
 * Get a specific RFP document by ID
 */
export async function getRfpDocument(documentId: string) {
  const { data, error } = await supabase
    .from('rfp_documents')
    .select('*')
    .eq('id', documentId)
    .single();

  if (error) {
    console.error('Error fetching RFP document:', error);
    throw new Error('Failed to fetch RFP document');
  }

  // Verify user has access to the project
  const project = await getProject(data.project_id);
  if (!project) {
    throw new Error('You do not have access to this RFP document');
  }

  return data as RfpDocument;
}

/**
 * Create a document record in the database (without file upload)
 * This is used by the API route for file uploads
 */
export async function createRfpDocumentRecord(data: {
  name: string;
  document_type?: string;
  project_id: string;
  file_url: string;
  file_type?: string;
  file_size_bytes?: number;
  uploader_id: string;
}) {
  try {
    // Verify the user has access to the project
    const project = await getProject(data.project_id);
    if (!project) {
      return {
        success: false,
        error: { message: 'Project not found or you do not have access' }
      };
    }

    // Create the RFP document record
    const { data: documentData, error } = await supabase
      .from('rfp_documents')
      .insert({
        name: data.name,
        document_type: data.document_type,
        project_id: data.project_id,
        file_url: data.file_url,
        file_type: data.file_type,
        file_size_bytes: data.file_size_bytes,
        is_processed: false,
        processing_status: 'pending',
        uploader_id: data.uploader_id,
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating RFP document record:', error);
      return {
        success: false,
        error: { message: 'Failed to create document record', details: error.message }
      };
    }

    // Revalidate paths
    revalidatePath(`/app/projects/${data.project_id}`);
    revalidatePath(`/app/rfps`);

    return {
      success: true,
      data: documentData as RfpDocument,
    };
  } catch (error) {
    console.error('Error in createRfpDocumentRecord:', error);
    return {
      success: false,
      error: { message: error.message || 'Failed to create document record' }
    };
  }
}

/**
 * Create a new RFP document with file upload
 * Note: This is kept for backward compatibility, but the API route is preferred for uploads
 */
export async function createRfpDocument(
  formData: RfpDocumentFormData,
  file: File
) {
  const { userId } = auth();
  if (!userId) {
    throw new Error('You must be signed in to create an RFP document');
  }

  // Validate the form data
  const validationResult = rfpDocumentSchema.safeParse(formData);
  if (!validationResult.success) {
    return {
      success: false,
      error: validationResult.error.format(),
    };
  }

  // Verify the project exists and user has access
  const project = await getProject(formData.project_id);
  if (!project) {
    return {
      success: false,
      error: { message: 'Project not found or you do not have access' },
    };
  }

  try {
    // 1. Upload the file to storage
    const fileExtension = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExtension}`;
    const filePath = `${project.id}/${fileName}`;

    // Use the RFP documents bucket
    const bucketName = process.env.NEXT_PUBLIC_RFP_DOCUMENTS_BUCKET || 'rfp-documents';

    // Upload the file
    const { data: uploadData, error: uploadError } = await supabase
      .storage
      .from(bucketName)
      .upload(filePath, file);

    if (uploadError) {
      throw new Error(`Failed to upload file: ${uploadError.message}`);
    }

    // Get the public URL
    const { data: urlData } = supabase
      .storage
      .from(bucketName)
      .getPublicUrl(filePath);

    // 2. Create the RFP document record
    const result = await createRfpDocumentRecord({
      name: formData.name,
      document_type: formData.document_type,
      project_id: formData.project_id,
      file_url: urlData.publicUrl,
      file_type: file.type,
      file_size_bytes: file.size,
      uploader_id: userId,
    });

    if (!result.success) {
      // If there's an error creating the record, attempt to delete the uploaded file
      await supabase.storage.from(bucketName).remove([filePath]);
      throw new Error(result.error?.message || 'Failed to create RFP document');
    }

    return result;
  } catch (error) {
    console.error('Error creating RFP document:', error);
    return {
      success: false,
      error: { message: error.message || 'Failed to create RFP document' },
    };
  }
}

/**
 * Update an RFP document metadata (not the file)
 */
export async function updateRfpDocument(documentId: string, formData: {
  name?: string;
  document_type?: 'rfp' | 'rfq' | 'rfi' | 'addendum' | 'q_and_a' | 'other';
}) {
  // Get the document first to verify access
  const document = await getRfpDocument(documentId);
  if (!document) {
    return {
      success: false,
      error: { message: 'RFP document not found or you do not have access' },
    };
  }

  // Update the document
  const { data, error } = await supabase
    .from('rfp_documents')
    .update(formData)
    .eq('id', documentId)
    .select()
    .single();

  if (error) {
    console.error('Error updating RFP document:', error);
    return {
      success: false,
      error: { message: 'Failed to update RFP document', details: error.message },
    };
  }

  // Revalidate paths
  revalidatePath(`/app/projects/${document.project_id}`);
  revalidatePath(`/app/rfps`);
  revalidatePath(`/app/rfps/${documentId}`);

  return {
    success: true,
    data: data as RfpDocument,
  };
}

/**
 * Delete an RFP document
 */
export async function deleteRfpDocument(documentId: string) {
  // Get the document first to verify access and get project_id for revalidation
  const document = await getRfpDocument(documentId);
  if (!document) {
    return {
      success: false,
      error: { message: 'RFP document not found or you do not have access' },
    };
  }

  try {
    // 1. Delete the file from storage if it exists
    if (document.file_url) {
      // Extract the path from the URL
      const bucketName = process.env.NEXT_PUBLIC_RFP_DOCUMENTS_BUCKET || 'rfp-documents';
      const url = new URL(document.file_url);
      const pathMatch = url.pathname.match(new RegExp(`/${bucketName}/(.+)`));

      if (pathMatch && pathMatch[1]) {
        const filePath = pathMatch[1];
        await supabase.storage.from(bucketName).remove([filePath]);
      }
    }

    // 2. Delete the document record
    const { error } = await supabase
      .from('rfp_documents')
      .delete()
      .eq('id', documentId);

    if (error) {
      throw new Error(`Failed to delete RFP document: ${error.message}`);
    }

    // Revalidate paths
    revalidatePath(`/app/projects/${document.project_id}`);
    revalidatePath(`/app/rfps`);

    return {
      success: true,
    };
  } catch (error) {
    console.error('Error deleting RFP document:', error);
    return {
      success: false,
      error: { message: error.message || 'Failed to delete RFP document' },
    };
  }
}

/**
 * Trigger document parsing (server action version)
 * This version is kept for backward compatibility with server components
 */
export async function triggerDocumentParsing(documentId: string) {
  // Get the document first to verify access
  const document = await getRfpDocument(documentId);
  if (!document) {
    return {
      success: false,
      error: { message: 'RFP document not found or you do not have access' },
    };
  }

  try {
    // Call our document parsing API endpoint
    const { userId } = auth();
    if (!userId) {
      return {
        success: false,
        error: { message: 'Authentication required' },
      };
    }

    const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/parse-document`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ documentId }),
      // In a server action, you need to pass cookies for authentication
      credentials: 'include',
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to start document parsing');
    }

    const result = await response.json();

    // Revalidate paths
    revalidatePath(`/app/projects/${document.project_id}`);
    revalidatePath(`/app/rfps/${documentId}`);

    return {
      success: true,
      data: document,
    };
  } catch (error) {
    console.error('Error triggering document parsing:', error);
    return {
      success: false,
      error: { message: error.message || 'Failed to trigger document parsing' },
    };
  }
}
