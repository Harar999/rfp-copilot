'use server';

import { revalidatePath } from 'next/cache';
import { supabase } from '@/lib/supabase/client';
import { z } from 'zod';
import { auth } from '@clerk/nextjs';
import { getProject } from './projects';

// Zod schema for evaluation validation
export const evaluationSchema = z.object({
  id: z.string().optional(),
  proposal_section_id: z.string().uuid("Invalid section ID"),
  reviewer_id: z.string(),
  status: z.enum(['pending', 'in_progress', 'completed']).default('completed'),
  score: z.number().int().min(1).max(10),
  feedback: z.string().optional().nullable(),
  is_approved: z.boolean().optional().nullable(),
  strengths: z.array(z.string()).optional(),
  weaknesses: z.array(z.string()).optional(),
  missing_requirements: z.array(z.string()).optional(),
  improvement_suggestions: z.array(z.string()).optional(),
});

type EvaluationData = z.infer<typeof evaluationSchema>;

/**
 * Get evaluations for a specific proposal section
 */
export async function getEvaluationsForSection(sectionId: string) {
  try {
    const { data: section, error: sectionError } = await supabase
      .from('proposal_sections')
      .select('project_id')
      .eq('id', sectionId)
      .single();

    if (sectionError) {
      console.error('Error fetching section:', sectionError);
      throw new Error('Section not found');
    }

    // Verify user has access to the project
    const project = await getProject(section.project_id);
    if (!project) {
      throw new Error('Project not found or you do not have access');
    }

    const { data, error } = await supabase
      .from('evaluations')
      .select(`
        *,
        reviewer:user_profiles(id, full_name, avatar_url)
      `)
      .eq('proposal_section_id', sectionId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching evaluations:', error);
      throw new Error('Failed to fetch evaluations');
    }

    return data;
  } catch (error) {
    console.error('Error in getEvaluationsForSection:', error);
    throw error;
  }
}

/**
 * Get a specific evaluation by ID
 */
export async function getEvaluation(evaluationId: string) {
  try {
    const { data, error } = await supabase
      .from('evaluations')
      .select(`
        *,
        reviewer:user_profiles(id, full_name, avatar_url),
        proposal_section:proposal_sections(id, title, project_id)
      `)
      .eq('id', evaluationId)
      .single();

    if (error) {
      console.error('Error fetching evaluation:', error);
      throw new Error('Failed to fetch evaluation');
    }

    // Verify user has access to the project
    const project = await getProject(data.proposal_section.project_id);
    if (!project) {
      throw new Error('You do not have access to this evaluation');
    }

    return data;
  } catch (error) {
    console.error('Error in getEvaluation:', error);
    throw error;
  }
}

/**
 * Create a new evaluation
 */
export async function createEvaluation(data: Omit<EvaluationData, 'id'>) {
  const { userId } = auth();
  if (!userId) {
    return {
      success: false,
      error: { message: 'You must be signed in to create an evaluation' }
    };
  }

  try {
    // Validate the data
    const validationResult = evaluationSchema.omit({ id: true }).safeParse({
      ...data,
      reviewer_id: userId  // Always use current user as reviewer
    });

    if (!validationResult.success) {
      return {
        success: false,
        error: validationResult.error.format()
      };
    }

    const validData = validationResult.data;

    // Verify the section exists and user has access
    const { data: section, error: sectionError } = await supabase
      .from('proposal_sections')
      .select('project_id')
      .eq('id', validData.proposal_section_id)
      .single();

    if (sectionError || !section) {
      return {
        success: false,
        error: { message: 'Section not found or you do not have access' }
      };
    }

    // Verify user has access to the project
    const project = await getProject(section.project_id);
    if (!project) {
      return {
        success: false,
        error: { message: 'You do not have access to this project' }
      };
    }

    // Create the evaluation
    const { data: newEvaluation, error } = await supabase
      .from('evaluations')
      .insert({
        ...validData,
        reviewer_id: userId,
        review_date: new Date().toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating evaluation:', error);
      return {
        success: false,
        error: { message: 'Failed to create evaluation', details: error.message }
      };
    }

    // Revalidate paths
    revalidatePath(`/app/projects/${section.project_id}`);
    revalidatePath(`/app/projects/${section.project_id}/proposal/${validData.proposal_section_id}`);
    revalidatePath(`/app/projects/${section.project_id}/proposal/${validData.proposal_section_id}/review`);

    return {
      success: true,
      data: newEvaluation
    };
  } catch (error) {
    console.error('Error in createEvaluation:', error);
    return {
      success: false,
      error: { message: error.message || 'An unknown error occurred' }
    };
  }
}

/**
 * Update an existing evaluation
 */
export async function updateEvaluation(id: string, data: Partial<Omit<EvaluationData, 'id' | 'reviewer_id'>>) {
  try {
    // Get the existing evaluation to verify access
    const existingEvaluation = await getEvaluation(id);
    if (!existingEvaluation) {
      return {
        success: false,
        error: { message: 'Evaluation not found or you do not have access' }
      };
    }

    // Only allow the reviewer to update their own evaluation
    const { userId } = auth();
    if (!userId || existingEvaluation.reviewer_id !== userId) {
      return {
        success: false,
        error: { message: 'You can only update your own evaluations' }
      };
    }

    // Update the evaluation
    const { data: updatedEvaluation, error } = await supabase
      .from('evaluations')
      .update({
        ...data,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating evaluation:', error);
      return {
        success: false,
        error: { message: 'Failed to update evaluation', details: error.message }
      };
    }

    // Revalidate paths
    revalidatePath(`/app/projects/${existingEvaluation.proposal_section.project_id}`);
    revalidatePath(`/app/projects/${existingEvaluation.proposal_section.project_id}/proposal/${existingEvaluation.proposal_section_id}`);
    revalidatePath(`/app/projects/${existingEvaluation.proposal_section.project_id}/proposal/${existingEvaluation.proposal_section_id}/review`);

    return {
      success: true,
      data: updatedEvaluation
    };
  } catch (error) {
    console.error('Error in updateEvaluation:', error);
    return {
      success: false,
      error: { message: error.message || 'An unknown error occurred' }
    };
  }
}

/**
 * Delete an evaluation
 */
export async function deleteEvaluation(id: string) {
  try {
    // Get the existing evaluation to verify access
    const existingEvaluation = await getEvaluation(id);
    if (!existingEvaluation) {
      return {
        success: false,
        error: { message: 'Evaluation not found or you do not have access' }
      };
    }

    // Only allow the reviewer to delete their own evaluation
    const { userId } = auth();
    if (!userId || existingEvaluation.reviewer_id !== userId) {
      return {
        success: false,
        error: { message: 'You can only delete your own evaluations' }
      };
    }

    // Delete the evaluation
    const { error } = await supabase
      .from('evaluations')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting evaluation:', error);
      return {
        success: false,
        error: { message: 'Failed to delete evaluation', details: error.message }
      };
    }

    // Revalidate paths
    revalidatePath(`/app/projects/${existingEvaluation.proposal_section.project_id}`);
    revalidatePath(`/app/projects/${existingEvaluation.proposal_section.project_id}/proposal/${existingEvaluation.proposal_section_id}`);

    return {
      success: true
    };
  } catch (error) {
    console.error('Error in deleteEvaluation:', error);
    return {
      success: false,
      error: { message: error.message || 'An unknown error occurred' }
    };
  }
}
