'use server';

import { revalidatePath } from 'next/cache';
import { supabase } from '@/lib/supabase/client';
import { z } from 'zod';
import { auth } from '@clerk/nextjs';
import { getProject } from './projects';

// Zod schema for proposal section validation
export const proposalSectionSchema = z.object({
  id: z.string().optional(),
  project_id: z.string().uuid("Invalid project ID"),
  title: z.string().min(3, "Section title must be at least 3 characters").max(100),
  content: z.string().min(1, "Content cannot be empty"),
  section_number: z.string().optional(),
  parent_section_id: z.string().optional().nullable(),
  status: z.enum(['draft', 'review', 'approved', 'final']).default('draft'),
  version: z.number().int().positive().default(1),
});

type ProposalSectionData = z.infer<typeof proposalSectionSchema>;

/**
 * Get all proposal sections for a project
 */
export async function getProposalSections(projectId: string) {
  // Verify user has access to the project
  const project = await getProject(projectId);
  if (!project) {
    throw new Error('Project not found or you do not have access');
  }

  const { data, error } = await supabase
    .from('proposal_sections')
    .select(`
      *,
      author:user_profiles(id, full_name, avatar_url)
    `)
    .eq('project_id', projectId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching proposal sections:', error);
    throw new Error('Failed to fetch proposal sections');
  }

  return data;
}

/**
 * Get a specific proposal section by ID
 */
export async function getProposalSection(sectionId: string) {
  const { data, error } = await supabase
    .from('proposal_sections')
    .select(`
      *,
      author:user_profiles(id, full_name, avatar_url)
    `)
    .eq('id', sectionId)
    .single();

  if (error) {
    console.error('Error fetching proposal section:', error);
    throw new Error('Failed to fetch proposal section');
  }

  // Verify user has access to the project
  const project = await getProject(data.project_id);
  if (!project) {
    throw new Error('You do not have access to this proposal section');
  }

  return data;
}

/**
 * Create a new proposal section
 */
export async function createProposalSection(data: Omit<ProposalSectionData, 'id'>) {
  const { userId } = auth();
  if (!userId) {
    return {
      success: false,
      error: { message: 'You must be signed in to create a proposal section' }
    };
  }

  try {
    // Validate the data
    const validationResult = proposalSectionSchema.omit({ id: true }).safeParse(data);
    if (!validationResult.success) {
      return {
        success: false,
        error: validationResult.error.format()
      };
    }

    const validData = validationResult.data;

    // Verify user has access to the project
    const project = await getProject(validData.project_id);
    if (!project) {
      return {
        success: false,
        error: { message: 'Project not found or you do not have access' }
      };
    }

    // Create the section
    const { data: newSection, error } = await supabase
      .from('proposal_sections')
      .insert({
        ...validData,
        author_id: userId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating proposal section:', error);
      return {
        success: false,
        error: { message: 'Failed to create proposal section', details: error.message }
      };
    }

    // Revalidate paths
    revalidatePath(`/app/projects/${validData.project_id}`);
    revalidatePath(`/app/projects/${validData.project_id}/proposal`);

    return {
      success: true,
      data: newSection
    };
  } catch (error) {
    console.error('Error in createProposalSection:', error);
    return {
      success: false,
      error: { message: error.message || 'An unknown error occurred' }
    };
  }
}

/**
 * Update an existing proposal section
 */
export async function updateProposalSection(id: string, data: Omit<ProposalSectionData, 'id'>) {
  try {
    // Validate the data
    const validationResult = proposalSectionSchema.omit({ id: true }).safeParse(data);
    if (!validationResult.success) {
      return {
        success: false,
        error: validationResult.error.format()
      };
    }

    const validData = validationResult.data;

    // Verify the section exists and user has access
    const existingSection = await getProposalSection(id);
    if (!existingSection) {
      return {
        success: false,
        error: { message: 'Proposal section not found or you do not have access' }
      };
    }

    // Update the section
    const { data: updatedSection, error } = await supabase
      .from('proposal_sections')
      .update({
        ...validData,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating proposal section:', error);
      return {
        success: false,
        error: { message: 'Failed to update proposal section', details: error.message }
      };
    }

    // Revalidate paths
    revalidatePath(`/app/projects/${validData.project_id}`);
    revalidatePath(`/app/projects/${validData.project_id}/proposal`);
    revalidatePath(`/app/projects/${validData.project_id}/proposal/${id}`);

    return {
      success: true,
      data: updatedSection
    };
  } catch (error) {
    console.error('Error in updateProposalSection:', error);
    return {
      success: false,
      error: { message: error.message || 'An unknown error occurred' }
    };
  }
}

/**
 * Delete a proposal section
 */
export async function deleteProposalSection(id: string) {
  try {
    // Verify the section exists and user has access
    const existingSection = await getProposalSection(id);
    if (!existingSection) {
      return {
        success: false,
        error: { message: 'Proposal section not found or you do not have access' }
      };
    }

    // Delete the section
    const { error } = await supabase
      .from('proposal_sections')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting proposal section:', error);
      return {
        success: false,
        error: { message: 'Failed to delete proposal section', details: error.message }
      };
    }

    // Revalidate paths
    revalidatePath(`/app/projects/${existingSection.project_id}`);
    revalidatePath(`/app/projects/${existingSection.project_id}/proposal`);

    return {
      success: true
    };
  } catch (error) {
    console.error('Error in deleteProposalSection:', error);
    return {
      success: false,
      error: { message: error.message || 'An unknown error occurred' }
    };
  }
}
