/**
 * TypeScript definitions for the Supabase database schema
 * These types define the shape of the data we expect from our database tables
 */

// Utility type for tables with standard timestamps
interface TimeStamps {
  created_at: string;
  updated_at: string;
}

// Organization
export interface Organization extends TimeStamps {
  id: string;
  name: string;
  industry: string;
  logo_url?: string;
  website?: string;
}

// User profile (extends Clerk user data)
export interface UserProfile extends TimeStamps {
  id: string; // Matches Clerk user ID
  organization_id: string;
  full_name: string;
  email: string;
  role: 'admin' | 'member' | 'reviewer';
  avatar_url?: string;
}

// Project
export interface Project extends TimeStamps {
  id: string;
  organization_id: string;
  name: string;
  client: string;
  description?: string;
  due_date: string;
  status: 'not_started' | 'in_progress' | 'completed' | 'archived';
}

// RFP Document
export interface RFP extends TimeStamps {
  id: string;
  project_id: string;
  title: string;
  issuer: string;
  release_date: string;
  due_date: string;
  description?: string;
  status: 'not_analyzed' | 'analyzing' | 'analyzed';
  document_url?: string;
}

// RFP Requirement
export interface Requirement extends TimeStamps {
  id: string;
  rfp_id: string;
  section: string;
  text: string;
  requirement_id: string; // E.g., "R-001" (from the RFP document)
  importance: 'low' | 'medium' | 'high' | 'critical';
}

// Compliance Matrix Row
export interface ComplianceItem extends TimeStamps {
  id: string;
  requirement_id: string;
  project_id: string;
  response?: string;
  status: 'not_started' | 'in_progress' | 'met' | 'pending' | 'at_risk';
  assigned_to?: string; // User ID
}

// Proposal Draft
export interface ProposalDraft extends TimeStamps {
  id: string;
  project_id: string;
  title: string;
  content: string;
  section: string;
  version: number;
  status: 'draft' | 'review_ready' | 'in_review' | 'approved' | 'rejected';
  author_id: string; // User ID
}

// Review
export interface Review extends TimeStamps {
  id: string;
  draft_id: string;
  reviewer_id: string; // User ID
  status: 'pending' | 'completed';
  score: number; // 1-10
  comments?: string;
  reviewed_at?: string;
}

// Define the Database interface with all tables
export interface Database {
  organizations: Organization[];
  user_profiles: UserProfile[];
  projects: Project[];
  rfps: RFP[];
  requirements: Requirement[];
  compliance_items: ComplianceItem[];
  proposal_drafts: ProposalDraft[];
  reviews: Review[];
}

// Export type for Supabase row level types
export type Tables = {
  organizations: Organization;
  user_profiles: UserProfile;
  projects: Project;
  rfps: RFP;
  requirements: Requirement;
  compliance_items: ComplianceItem;
  proposal_drafts: ProposalDraft;
  reviews: Review;
};
