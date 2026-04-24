/**
 * TypeScript definitions for Supabase database schema
 * These types match the tables defined in the database migration
 */

/**
 * Common timestamp fields that all tables have
 */
export interface Timestamps {
  created_at: string;
  updated_at: string;
}

/**
 * Organizations
 */
export interface Organization extends Timestamps {
  id: string;
  name: string;
  slug: string;
  logo_url?: string | null;
  website?: string | null;
  industry?: string | null;
  size?: '1-10' | '11-50' | '51-200' | '201-1000' | '1000+' | null;
}

/**
 * Organization members (users)
 */
export interface OrganizationMember extends Timestamps {
  id: string;
  organization_id: string;
  auth_id: string; // External auth system ID (e.g., Clerk)
  email: string;
  full_name: string;
  role: 'owner' | 'admin' | 'member' | 'reviewer';
  avatar_url?: string | null;
  last_active_at?: string | null;
}

/**
 * Projects
 */
export interface Project extends Timestamps {
  id: string;
  organization_id: string;
  name: string;
  description?: string | null;
  client_name: string;
  client_website?: string | null;
  status: 'draft' | 'active' | 'submitted' | 'won' | 'lost' | 'cancelled' | 'archived';
  opportunity_size?: number | null;
  currency?: string | null;
  due_date?: string | null;
  submission_date?: string | null;
  owner_id?: string | null;
}

/**
 * RFP Documents
 */
export interface RfpDocument extends Timestamps {
  id: string;
  project_id: string;
  name: string;
  document_type?: 'rfp' | 'rfq' | 'rfi' | 'addendum' | 'q_and_a' | 'other' | null;
  file_url: string;
  file_type?: string | null;
  file_size_bytes?: number | null;
  page_count?: number | null;
  is_processed: boolean;
  processing_status?: 'pending' | 'processing' | 'completed' | 'failed' | null;
  processing_error?: string | null;
  uploader_id?: string | null;
}

/**
 * RFP Sections
 */
export interface RfpSection extends Timestamps {
  id: string;
  rfp_document_id: string;
  project_id: string;
  title: string;
  content: string;
  page_number?: number | null;
  page_range?: string | null;
  section_number?: string | null;
  parent_section_id?: string | null;
  importance?: 'low' | 'medium' | 'high' | 'critical' | null;
  extraction_confidence?: number | null;
}

/**
 * Requirements
 */
export interface Requirement extends Timestamps {
  id: string;
  project_id: string;
  rfp_section_id: string;
  requirement_text: string;
  requirement_code?: string | null;
  category?: string | null;
  is_mandatory?: boolean | null;
  importance?: 'low' | 'medium' | 'high' | 'critical' | null;
  extraction_confidence?: number | null;
}

/**
 * Compliance Matrix Rows
 */
export interface ComplianceMatrixRow extends Timestamps {
  id: string;
  project_id: string;
  requirement_id: string;
  compliance_status: 'not_started' | 'in_progress' | 'compliant' | 'partially_compliant' | 'non_compliant' | 'not_applicable';
  response_text?: string | null;
  assigned_to_id?: string | null;
  compliance_strategy?: 'fully_compliant' | 'future_compliant' | 'alternative' | 'partial_compliance' | null;
  evidence_text?: string | null;
  proposal_section_reference?: string | null;
}

/**
 * Proposal Sections
 */
export interface ProposalSection extends Timestamps {
  id: string;
  project_id: string;
  title: string;
  content?: string | null;
  section_number?: string | null;
  parent_section_id?: string | null;
  status?: 'draft' | 'review' | 'approved' | 'final' | null;
  version?: number | null;
  author_id?: string | null;
}

/**
 * Evaluations
 */
export interface Evaluation extends Timestamps {
  id: string;
  proposal_section_id: string;
  reviewer_id: string;
  status: 'pending' | 'in_progress' | 'completed';
  score?: number | null;
  feedback?: string | null;
  is_approved?: boolean | null;
  review_date?: string | null;
}

/**
 * Artifacts
 */
export interface Artifact extends Timestamps {
  id: string;
  project_id: string;
  name: string;
  description?: string | null;
  file_url: string;
  file_type?: string | null;
  file_size_bytes?: number | null;
  type: 'proposal_document' | 'supporting_document' | 'reference' | 'image' | 'other';
  uploader_id?: string | null;
  proposal_section_id?: string | null;
}

/**
 * Database interface for type safety
 */
export interface Database {
  organizations: Organization[];
  organization_members: OrganizationMember[];
  projects: Project[];
  rfp_documents: RfpDocument[];
  rfp_sections: RfpSection[];
  requirements: Requirement[];
  compliance_matrix_rows: ComplianceMatrixRow[];
  proposal_sections: ProposalSection[];
  evaluations: Evaluation[];
  artifacts: Artifact[];
}

/**
 * Table definitions for the Supabase client
 */
export type Tables = {
  organizations: Organization;
  organization_members: OrganizationMember;
  projects: Project;
  rfp_documents: RfpDocument;
  rfp_sections: RfpSection;
  requirements: Requirement;
  compliance_matrix_rows: ComplianceMatrixRow;
  proposal_sections: ProposalSection;
  evaluations: Evaluation;
  artifacts: Artifact;
}
