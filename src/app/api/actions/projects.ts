'use server';

import { revalidatePath } from 'next/cache';
import { getSupabaseAdmin, supabase } from '@/lib/supabase/client';
import { z } from 'zod';
import { auth } from '@clerk/nextjs';
import { redirect } from 'next/navigation';
import { type Project } from '@/types/supabase';

// Zod schema for project creation and updates
export const projectSchema = z.object({
  name: z.string().min(3, "Project name must be at least 3 characters").max(100),
  description: z.string().optional(),
  client_name: z.string().min(2, "Client name must be at least 2 characters").max(100),
  client_website: z.string().url().optional().or(z.literal('')),
  status: z.enum(['draft', 'active', 'submitted', 'won', 'lost', 'cancelled', 'archived']),
  opportunity_size: z.number().positive().optional(),
  currency: z.string().optional(),
  due_date: z.string().optional(), // ISO date string
});

type ProjectFormData = z.infer<typeof projectSchema>;

/**
 * Get the current user's organization ID
 */
async function getUserOrganizationId() {
  const { userId } = auth();
  if (!userId) {
    return null;
  }

  // Get the user's organization from Supabase
  const { data, error } = await supabase
    .from('organization_members')
    .select('organization_id')
    .eq('auth_id', userId)
    .single();

  if (error || !data) {
    console.error('Error getting user organization:', error);
    return null;
  }

  return data.organization_id;
}

/**
 * Get all projects for the current user's organization
 */
export async function getProjects() {
  const organizationId = await getUserOrganizationId();
  if (!organizationId) {
    return [];
  }

  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching projects:', error);
    throw new Error('Failed to fetch projects');
  }

  return data as Project[];
}

/**
 * Get a specific project by ID
 */
export async function getProject(projectId: string) {
  const organizationId = await getUserOrganizationId();
  if (!organizationId) {
    return null;
  }

  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('id', projectId)
    .eq('organization_id', organizationId)
    .single();

  if (error) {
    console.error('Error fetching project:', error);
    throw new Error('Failed to fetch project');
  }

  return data as Project;
}

/**
 * Create a new project
 */
export async function createProject(formData: ProjectFormData) {
  const { userId } = auth();
  if (!userId) {
    throw new Error('You must be signed in to create a project');
  }

  // Validate the form data
  const validationResult = projectSchema.safeParse(formData);
  if (!validationResult.success) {
    return {
      success: false,
      error: validationResult.error.format(),
    };
  }

  const organizationId = await getUserOrganizationId();
  if (!organizationId) {
    throw new Error('You are not a member of any organization');
  }

  // Create the project
  const { data, error } = await supabase
    .from('projects')
    .insert({
      ...validationResult.data,
      organization_id: organizationId,
      owner_id: userId,
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating project:', error);
    return {
      success: false,
      error: { message: 'Failed to create project', details: error.message },
    };
  }

  // Revalidate the projects path
  revalidatePath('/app/dashboard');
  revalidatePath('/app/projects');

  return {
    success: true,
    data: data as Project,
  };
}

/**
 * Update a project
 */
export async function updateProject(projectId: string, formData: ProjectFormData) {
  // Validate the form data
  const validationResult = projectSchema.safeParse(formData);
  if (!validationResult.success) {
    return {
      success: false,
      error: validationResult.error.format(),
    };
  }

  const organizationId = await getUserOrganizationId();
  if (!organizationId) {
    throw new Error('You are not a member of any organization');
  }

  // Verify the project belongs to the user's organization
  const project = await getProject(projectId);
  if (!project) {
    return {
      success: false,
      error: { message: 'Project not found' },
    };
  }

  // Update the project
  const { data, error } = await supabase
    .from('projects')
    .update(validationResult.data)
    .eq('id', projectId)
    .eq('organization_id', organizationId)
    .select()
    .single();

  if (error) {
    console.error('Error updating project:', error);
    return {
      success: false,
      error: { message: 'Failed to update project', details: error.message },
    };
  }

  // Revalidate the projects path
  revalidatePath('/app/dashboard');
  revalidatePath('/app/projects');
  revalidatePath(`/app/projects/${projectId}`);

  return {
    success: true,
    data: data as Project,
  };
}

/**
 * Delete a project
 */
export async function deleteProject(projectId: string) {
  const organizationId = await getUserOrganizationId();
  if (!organizationId) {
    throw new Error('You are not a member of any organization');
  }

  // Verify the project belongs to the user's organization
  const project = await getProject(projectId);
  if (!project) {
    return {
      success: false,
      error: { message: 'Project not found' },
    };
  }

  // Delete the project
  const { error } = await supabase
    .from('projects')
    .delete()
    .eq('id', projectId)
    .eq('organization_id', organizationId);

  if (error) {
    console.error('Error deleting project:', error);
    return {
      success: false,
      error: { message: 'Failed to delete project', details: error.message },
    };
  }

  // Revalidate the projects path
  revalidatePath('/app/dashboard');
  revalidatePath('/app/projects');

  // Redirect to projects page
  redirect('/app/projects');
}
