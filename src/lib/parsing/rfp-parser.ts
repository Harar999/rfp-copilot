import { supabase } from '@/lib/supabase/client';
import { getRfpDocument } from '@/app/api/actions/rfp-documents';
import { extractTextFromDocument } from './text-extractor';
import { splitIntoSections } from './section-splitter';
import { extractRequirements } from './requirement-extractor';
import { revalidatePath } from 'next/cache';

/**
 * Main function to parse an RFP document
 * Follows a clear pipeline of steps
 */
export async function parseRfpDocument(documentId: string, userId: string) {
  try {
    // 1. Update document status to "processing"
    const updateResult = await updateDocumentStatus(documentId, 'processing');
    if (!updateResult.success) {
      return {
        success: false,
        error: `Failed to update document status: ${updateResult.error}`
      };
    }

    // 2. Load document metadata
    console.log(`[Parser] Loading document metadata for ${documentId}`);
    const document = await getRfpDocument(documentId);

    if (!document) {
      await updateDocumentStatus(documentId, 'failed', 'Document not found');
      return {
        success: false,
        error: 'Document not found'
      };
    }

    if (!document.file_url) {
      await updateDocumentStatus(documentId, 'failed', 'Document has no file URL');
      return {
        success: false,
        error: 'Document has no file URL'
      };
    }

    // 3. Extract raw text from document
    console.log(`[Parser] Extracting text from document ${documentId}`);
    const extractionResult = await extractTextFromDocument(document.file_url);

    if (!extractionResult.success) {
      await updateDocumentStatus(documentId, 'failed', `Text extraction failed: ${extractionResult.error}`);
      return {
        success: false,
        error: `Text extraction failed: ${extractionResult.error}`
      };
    }

    const rawText = extractionResult.text;

    // 4. Split text into sections
    console.log(`[Parser] Splitting document into sections`);
    const sectionsResult = await splitIntoSections(rawText, documentId);

    if (!sectionsResult.success) {
      await updateDocumentStatus(documentId, 'failed', `Section splitting failed: ${sectionsResult.error}`);
      return {
        success: false,
        error: `Section splitting failed: ${sectionsResult.error}`
      };
    }

    // 5. Save sections to database
    console.log(`[Parser] Saving ${sectionsResult.sections.length} sections to database`);
    const saveSectionsResult = await saveSections(sectionsResult.sections, document.id, document.project_id);

    if (!saveSectionsResult.success) {
      await updateDocumentStatus(documentId, 'failed', `Failed to save sections: ${saveSectionsResult.error}`);
      return {
        success: false,
        error: `Failed to save sections: ${saveSectionsResult.error}`
      };
    }

    // 6. Extract requirements from sections
    console.log(`[Parser] Extracting requirements from sections`);
    const requirementsResult = await extractRequirements(sectionsResult.sections, documentId);

    if (!requirementsResult.success) {
      await updateDocumentStatus(documentId, 'failed', `Requirements extraction failed: ${requirementsResult.error}`);
      return {
        success: false,
        error: `Requirements extraction failed: ${requirementsResult.error}`
      };
    }

    // 7. Save requirements to database
    console.log(`[Parser] Saving ${requirementsResult.requirements.length} requirements to database`);
    const saveRequirementsResult = await saveRequirements(requirementsResult.requirements, document.id, document.project_id);

    if (!saveRequirementsResult.success) {
      await updateDocumentStatus(documentId, 'failed', `Failed to save requirements: ${saveRequirementsResult.error}`);
      return {
        success: false,
        error: `Failed to save requirements: ${saveRequirementsResult.error}`
      };
    }

    // 8. Mark document as processed
    console.log(`[Parser] Marking document as processed`);
    const completionResult = await updateDocumentStatus(documentId, 'completed');

    if (!completionResult.success) {
      return {
        success: false,
        error: `Failed to update document status: ${completionResult.error}`
      };
    }

    // 9. Return success with stats
    console.log(`[Parser] Document parsing completed successfully`);

    // Revalidate relevant paths
    revalidatePath(`/app/projects/${document.project_id}`);
    revalidatePath(`/app/projects/${document.project_id}/documents`);

    return {
      success: true,
      stats: {
        sections: sectionsResult.sections.length,
        requirements: requirementsResult.requirements.length
      }
    };
  } catch (error) {
    console.error('Error parsing document:', error);
    await updateDocumentStatus(documentId, 'failed', error.message || 'Unknown error');

    return {
      success: false,
      error: error.message || 'Unknown error during parsing'
    };
  }
}

/**
 * Update the status of a document in the database
 */
async function updateDocumentStatus(
  documentId: string,
  status: 'pending' | 'processing' | 'completed' | 'failed',
  errorMessage?: string
) {
  try {
    const updateData: Record<string, any> = {
      processing_status: status,
    };

    // If completed, mark as processed
    if (status === 'completed') {
      updateData.is_processed = true;
    }

    // If failed, add error message
    if (status === 'failed' && errorMessage) {
      updateData.processing_error = errorMessage;
    }

    const { error } = await supabase
      .from('rfp_documents')
      .update(updateData)
      .eq('id', documentId);

    if (error) {
      console.error(`Error updating document status to ${status}:`, error);
      return {
        success: false,
        error: error.message
      };
    }

    return {
      success: true
    };
  } catch (error) {
    console.error(`Error updating document status to ${status}:`, error);
    return {
      success: false,
      error: error.message || 'Unknown error'
    };
  }
}

/**
 * Save sections to the database
 */
async function saveSections(
  sections: { title: string; content: string; section_number?: string }[],
  rfpDocumentId: string,
  projectId: string
) {
  try {
    // Prepare sections for insertion
    const sectionsToInsert = sections.map((section, index) => ({
      rfp_document_id: rfpDocumentId,
      project_id: projectId,
      title: section.title,
      content: section.content,
      section_number: section.section_number || `${index + 1}`,
      extraction_confidence: 0.8, // Placeholder for confidence score
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }));

    // Insert sections in batches if needed
    const { data, error } = await supabase
      .from('rfp_sections')
      .insert(sectionsToInsert)
      .select();

    if (error) {
      console.error('Error saving sections:', error);
      return {
        success: false,
        error: error.message
      };
    }

    return {
      success: true,
      sections: data
    };
  } catch (error) {
    console.error('Error saving sections:', error);
    return {
      success: false,
      error: error.message || 'Unknown error'
    };
  }
}

/**
 * Save requirements to the database
 */
async function saveRequirements(
  requirements: { text: string; section_id?: string; importance: string; requirement_code?: string }[],
  rfpDocumentId: string,
  projectId: string
) {
  try {
    // Prepare requirements for insertion
    const requirementsToInsert = requirements.map((req, index) => ({
      project_id: projectId,
      rfp_section_id: req.section_id || null, // May not be available
      rfp_id: rfpDocumentId, // Link to the RFP document directly
      requirement_text: req.text,
      requirement_code: req.requirement_code || `REQ-${String(index + 1).padStart(3, '0')}`,
      category: 'unknown', // Placeholder, would be classified in a real implementation
      importance: req.importance || 'medium',
      extraction_confidence: 0.7, // Placeholder for confidence score
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }));

    // Insert requirements
    const { data, error } = await supabase
      .from('requirements')
      .insert(requirementsToInsert)
      .select();

    if (error) {
      console.error('Error saving requirements:', error);
      return {
        success: false,
        error: error.message
      };
    }

    return {
      success: true,
      requirements: data
    };
  } catch (error) {
    console.error('Error saving requirements:', error);
    return {
      success: false,
      error: error.message || 'Unknown error'
    };
  }
}
