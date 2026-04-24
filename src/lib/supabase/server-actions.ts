'use server';

import { createClient } from '@supabase/supabase-js';
import type { Tables } from './types';

// Initialize the Supabase admin client with service role key
// This allows server components to bypass RLS policies when needed
// IMPORTANT: This should ONLY be used in server components, never exposed to the client
const supabaseAdmin = createClient<Tables>(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  {
    auth: {
      persistSession: false,
    },
  }
);

// Create a new user profile when a user signs up
export async function createUserProfile(
  userId: string,
  organizationId: string,
  fullName: string,
  email: string,
  role: 'admin' | 'member' | 'reviewer' = 'member',
  avatarUrl?: string,
) {
  try {
    const { data, error } = await supabaseAdmin
      .from('user_profiles')
      .insert({
        id: userId,
        organization_id: organizationId,
        full_name: fullName,
        email,
        role,
        avatar_url: avatarUrl,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error('Error creating user profile:', error);
    return { success: false, error };
  }
}

// Create a new organization
export async function createOrganization(
  name: string,
  industry: string,
  logoUrl?: string,
  website?: string,
) {
  try {
    // Generate a unique ID for the organization
    const id = `org_${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 9)}`;

    const { data, error } = await supabaseAdmin
      .from('organizations')
      .insert({
        id,
        name,
        industry,
        logo_url: logoUrl,
        website,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error('Error creating organization:', error);
    return { success: false, error };
  }
}

// Get organization data with members
export async function getOrganizationWithMembers(organizationId: string) {
  try {
    // Get organization details
    const { data: organization, error: orgError } = await supabaseAdmin
      .from('organizations')
      .select('*')
      .eq('id', organizationId)
      .single();

    if (orgError) throw orgError;

    // Get members of the organization
    const { data: members, error: membersError } = await supabaseAdmin
      .from('user_profiles')
      .select('*')
      .eq('organization_id', organizationId);

    if (membersError) throw membersError;

    return {
      success: true,
      data: {
        organization,
        members: members || [],
      },
    };
  } catch (error) {
    console.error('Error fetching organization with members:', error);
    return { success: false, error };
  }
}

// Get projects for an organization
export async function getProjectsForOrganization(organizationId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from('projects')
      .select('*')
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    console.error('Error fetching projects:', error);
    return { success: false, error, data: [] };
  }
}

// Get RFPs for a project
export async function getRFPsForProject(projectId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from('rfps')
      .select('*')
      .eq('project_id', projectId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    console.error('Error fetching RFPs:', error);
    return { success: false, error, data: [] };
  }
}

// Get requirements for an RFP
export async function getRequirementsForRFP(rfpId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from('requirements')
      .select('*')
      .eq('rfp_id', rfpId)
      .order('requirement_id', { ascending: true });

    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    console.error('Error fetching requirements:', error);
    return { success: false, error, data: [] };
  }
}

// Get compliance matrix for a project
export async function getComplianceMatrixForProject(projectId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from('compliance_items')
      .select(`
        *,
        requirement:requirements(*)
      `)
      .eq('project_id', projectId);

    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    console.error('Error fetching compliance matrix:', error);
    return { success: false, error, data: [] };
  }
}

// Get drafts for a project
export async function getDraftsForProject(projectId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from('proposal_drafts')
      .select(`
        *,
        author:user_profiles(id, full_name, avatar_url)
      `)
      .eq('project_id', projectId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    console.error('Error fetching drafts:', error);
    return { success: false, error, data: [] };
  }
}

// Get reviews for a draft
export async function getReviewsForDraft(draftId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from('reviews')
      .select(`
        *,
        reviewer:user_profiles(id, full_name, avatar_url)
      `)
      .eq('draft_id', draftId);

    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    console.error('Error fetching reviews:', error);
    return { success: false, error, data: [] };
  }
}

// Get pending reviews for a user
export async function getPendingReviewsForUser(userId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from('reviews')
      .select(`
        *,
        draft:proposal_drafts(id, title, project_id, author_id)
      `)
      .eq('reviewer_id', userId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    console.error('Error fetching pending reviews:', error);
    return { success: false, error, data: [] };
  }
}
