import { supabase, handleSupabaseError, generateId } from './client';
import type {
  Organization,
  UserProfile,
  Project,
  RFP,
  Requirement,
  ComplianceItem,
  ProposalDraft,
  Review,
  Tables
} from './types';

/**
 * Organizations
 */
export const organizations = {
  async getById(id: string): Promise<Organization | null> {
    try {
      const { data, error } = await supabase
        .from('organizations')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'fetch organization');
    }
  },

  async getForUser(userId: string): Promise<Organization | null> {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('organization_id')
        .eq('id', userId)
        .single();

      if (error) throw error;
      if (!data?.organization_id) return null;

      return await this.getById(data.organization_id);
    } catch (error) {
      return handleSupabaseError(error, 'fetch organization for user');
    }
  },

  async create(organization: Omit<Organization, 'id' | 'created_at' | 'updated_at'>): Promise<Organization | null> {
    try {
      const id = generateId('org_');
      const newOrg = {
        id,
        ...organization,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from('organizations')
        .insert(newOrg)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'create organization');
    }
  },

  async update(id: string, updates: Partial<Omit<Organization, 'id' | 'created_at' | 'updated_at'>>): Promise<Organization | null> {
    try {
      const { data, error } = await supabase
        .from('organizations')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'update organization');
    }
  }
};

/**
 * User Profiles
 */
export const userProfiles = {
  async getById(id: string): Promise<UserProfile | null> {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'fetch user profile');
    }
  },

  async create(profile: Omit<UserProfile, 'created_at' | 'updated_at'>): Promise<UserProfile | null> {
    try {
      const newProfile = {
        ...profile,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from('user_profiles')
        .insert(newProfile)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'create user profile');
    }
  },

  async update(id: string, updates: Partial<Omit<UserProfile, 'id' | 'created_at' | 'updated_at'>>): Promise<UserProfile | null> {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'update user profile');
    }
  },

  async getByOrganization(organizationId: string): Promise<UserProfile[] | null> {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('organization_id', organizationId);

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'fetch users by organization');
    }
  }
};

/**
 * Projects
 */
export const projects = {
  async getById(id: string): Promise<Project | null> {
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'fetch project');
    }
  },

  async getByOrganization(organizationId: string): Promise<Project[] | null> {
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'fetch projects by organization');
    }
  },

  async create(project: Omit<Project, 'id' | 'created_at' | 'updated_at'>): Promise<Project | null> {
    try {
      const id = generateId('proj_');
      const newProject = {
        id,
        ...project,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from('projects')
        .insert(newProject)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'create project');
    }
  },

  async update(id: string, updates: Partial<Omit<Project, 'id' | 'created_at' | 'updated_at'>>): Promise<Project | null> {
    try {
      const { data, error } = await supabase
        .from('projects')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'update project');
    }
  }
};

/**
 * RFPs
 */
export const rfps = {
  async getById(id: string): Promise<RFP | null> {
    try {
      const { data, error } = await supabase
        .from('rfps')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'fetch RFP');
    }
  },

  async getByProject(projectId: string): Promise<RFP[] | null> {
    try {
      const { data, error } = await supabase
        .from('rfps')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'fetch RFPs by project');
    }
  },

  async create(rfp: Omit<RFP, 'id' | 'created_at' | 'updated_at'>): Promise<RFP | null> {
    try {
      const id = generateId('rfp_');
      const newRfp = {
        id,
        ...rfp,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from('rfps')
        .insert(newRfp)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'create RFP');
    }
  },

  async update(id: string, updates: Partial<Omit<RFP, 'id' | 'created_at' | 'updated_at'>>): Promise<RFP | null> {
    try {
      const { data, error } = await supabase
        .from('rfps')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'update RFP');
    }
  }
};

/**
 * Requirements
 */
export const requirements = {
  async getById(id: string): Promise<Requirement | null> {
    try {
      const { data, error } = await supabase
        .from('requirements')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'fetch requirement');
    }
  },

  async getByRFP(rfpId: string): Promise<Requirement[] | null> {
    try {
      const { data, error } = await supabase
        .from('requirements')
        .select('*')
        .eq('rfp_id', rfpId)
        .order('requirement_id', { ascending: true });

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'fetch requirements by RFP');
    }
  },

  async create(requirement: Omit<Requirement, 'id' | 'created_at' | 'updated_at'>): Promise<Requirement | null> {
    try {
      const id = generateId('req_');
      const newRequirement = {
        id,
        ...requirement,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from('requirements')
        .insert(newRequirement)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'create requirement');
    }
  },

  async createMany(requirements: Omit<Requirement, 'id' | 'created_at' | 'updated_at'>[]): Promise<Requirement[] | null> {
    try {
      const newRequirements = requirements.map(req => ({
        id: generateId('req_'),
        ...req,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }));

      const { data, error } = await supabase
        .from('requirements')
        .insert(newRequirements)
        .select();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'create requirements in bulk');
    }
  },

  async update(id: string, updates: Partial<Omit<Requirement, 'id' | 'created_at' | 'updated_at'>>): Promise<Requirement | null> {
    try {
      const { data, error } = await supabase
        .from('requirements')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'update requirement');
    }
  }
};

/**
 * Compliance Matrix Items
 */
export const complianceItems = {
  async getById(id: string): Promise<ComplianceItem | null> {
    try {
      const { data, error } = await supabase
        .from('compliance_items')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'fetch compliance item');
    }
  },

  async getByRequirement(requirementId: string): Promise<ComplianceItem | null> {
    try {
      const { data, error } = await supabase
        .from('compliance_items')
        .select('*')
        .eq('requirement_id', requirementId)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'fetch compliance item by requirement');
    }
  },

  async getByProject(projectId: string): Promise<ComplianceItem[] | null> {
    try {
      const { data, error } = await supabase
        .from('compliance_items')
        .select('*')
        .eq('project_id', projectId);

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'fetch compliance items by project');
    }
  },

  async create(item: Omit<ComplianceItem, 'id' | 'created_at' | 'updated_at'>): Promise<ComplianceItem | null> {
    try {
      const id = generateId('comp_');
      const newItem = {
        id,
        ...item,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from('compliance_items')
        .insert(newItem)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'create compliance item');
    }
  },

  async update(id: string, updates: Partial<Omit<ComplianceItem, 'id' | 'created_at' | 'updated_at'>>): Promise<ComplianceItem | null> {
    try {
      const { data, error } = await supabase
        .from('compliance_items')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'update compliance item');
    }
  }
};

/**
 * Proposal Drafts
 */
export const proposalDrafts = {
  async getById(id: string): Promise<ProposalDraft | null> {
    try {
      const { data, error } = await supabase
        .from('proposal_drafts')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'fetch proposal draft');
    }
  },

  async getByProject(projectId: string): Promise<ProposalDraft[] | null> {
    try {
      const { data, error } = await supabase
        .from('proposal_drafts')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'fetch proposal drafts by project');
    }
  },

  async getByAuthor(authorId: string): Promise<ProposalDraft[] | null> {
    try {
      const { data, error } = await supabase
        .from('proposal_drafts')
        .select('*')
        .eq('author_id', authorId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'fetch proposal drafts by author');
    }
  },

  async create(draft: Omit<ProposalDraft, 'id' | 'created_at' | 'updated_at'>): Promise<ProposalDraft | null> {
    try {
      const id = generateId('draft_');
      const newDraft = {
        id,
        ...draft,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from('proposal_drafts')
        .insert(newDraft)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'create proposal draft');
    }
  },

  async update(id: string, updates: Partial<Omit<ProposalDraft, 'id' | 'created_at' | 'updated_at'>>): Promise<ProposalDraft | null> {
    try {
      const { data, error } = await supabase
        .from('proposal_drafts')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'update proposal draft');
    }
  }
};

/**
 * Reviews
 */
export const reviews = {
  async getById(id: string): Promise<Review | null> {
    try {
      const { data, error } = await supabase
        .from('reviews')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'fetch review');
    }
  },

  async getByDraft(draftId: string): Promise<Review[] | null> {
    try {
      const { data, error } = await supabase
        .from('reviews')
        .select('*')
        .eq('draft_id', draftId);

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'fetch reviews by draft');
    }
  },

  async getByReviewer(reviewerId: string, status?: 'pending' | 'completed'): Promise<Review[] | null> {
    try {
      let query = supabase
        .from('reviews')
        .select('*')
        .eq('reviewer_id', reviewerId);

      if (status) {
        query = query.eq('status', status);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'fetch reviews by reviewer');
    }
  },

  async create(review: Omit<Review, 'id' | 'created_at' | 'updated_at'>): Promise<Review | null> {
    try {
      const id = generateId('review_');
      const newReview = {
        id,
        ...review,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from('reviews')
        .insert(newReview)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'create review');
    }
  },

  async update(id: string, updates: Partial<Omit<Review, 'id' | 'created_at' | 'updated_at'>>): Promise<Review | null> {
    try {
      const updatedReview = {
        ...updates,
        updated_at: new Date().toISOString(),
      };

      // If completing a review, add the reviewed_at timestamp
      if (updates.status === 'completed' && !updates.reviewed_at) {
        updatedReview.reviewed_at = new Date().toISOString();
      }

      const { data, error } = await supabase
        .from('reviews')
        .update(updatedReview)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleSupabaseError(error, 'update review');
    }
  }
};
