'use server';

import { revalidatePath } from 'next/cache';
import { supabase } from '@/lib/supabase/client';
import { z } from 'zod';
import { auth } from '@clerk/nextjs';
import { getProject } from './projects';

// Zod schema for compliance matrix row updates
export const complianceRowSchema = z.object({
  id: z.string().optional(),
  project_id: z.string().uuid("Invalid project ID"),
  requirement_id: z.string().uuid("Invalid requirement ID"),
  compliance_status: z.enum([
    'not_started',
    'in_progress',
    'compliant',
    'partially_compliant',
    'non_compliant',
    'not_applicable'
  ]),
  response_text: z.string().optional().nullable(),
  assigned_to_id: z.string().optional().nullable(),
  compliance_strategy: z.enum([
    'fully_compliant',
    'future_compliant',
    'alternative',
    'partial_compliance'
  ]).optional().nullable(),
  evidence_text: z.string().optional().nullable(),
  proposal_section_reference: z.string().optional().nullable(),
});

type ComplianceRowData = z.infer<typeof complianceRowSchema>;

/**
 * Get all requirements for a project with their compliance rows
 */
export async function getRequirementsWithCompliance(projectId: string) {
  // Verify user has access to the project
  const project = await getProject(projectId);
  if (!project) {
    throw new Error('Project not found or you do not have access');
  }

  // First, get all requirements for the project
  const { data: requirements, error: requirementsError } = await supabase
    .from('requirements')
    .select(`
      id,
      project_id,
      rfp_section_id,
      requirement_text,
      requirement_code,
      category,
      is_mandatory,
      importance,
      extraction_confidence,
      created_at,
      updated_at
    `)
    .eq('project_id', projectId)
    .order('requirement_code', { ascending: true });

  if (requirementsError) {
    console.error('Error fetching requirements:', requirementsError);
    throw new Error('Failed to fetch requirements');
  }

  // Then, get all compliance matrix rows for the project
  const { data: complianceRows, error: complianceError } = await supabase
    .from('compliance_matrix_rows')
    .select(`
      id,
      project_id,
      requirement_id,
      compliance_status,
      response_text,
      assigned_to_id,
      compliance_strategy,
      evidence_text,
      proposal_section_reference,
      created_at,
      updated_at
    `)
    .eq('project_id', projectId);

  if (complianceError) {
    console.error('Error fetching compliance rows:', complianceError);
    throw new Error('Failed to fetch compliance matrix data');
  }

  // Get team members for assignment
  const { data: teamMembers, error: teamError } = await supabase
    .from('organization_members')
    .select(`
      id,
      full_name,
      avatar_url
    `)
    .eq('organization_id', project.organization_id);

  if (teamError) {
    console.error('Error fetching team members:', teamError);
    throw new Error('Failed to fetch team members');
  }

  // Create a map of requirement ID to compliance row
  const complianceMap = complianceRows.reduce((map, row) => {
    map[row.requirement_id] = row;
    return map;
  }, {});

  // Combine requirements with their compliance rows
  const requirementsWithCompliance = requirements.map(req => {
    const complianceRow = complianceMap[req.id] || null;

    return {
      requirement: req,
      compliance: complianceRow,
      team_members: teamMembers
    };
  });

  return requirementsWithCompliance;
}

/**
 * Get all requirement categories for a project
 */
export async function getRequirementCategories(projectId: string) {
  // Verify user has access to the project
  const project = await getProject(projectId);
  if (!project) {
    throw new Error('Project not found or you do not have access');
  }

  // Get all unique categories for the project
  const { data, error } = await supabase
    .from('requirements')
    .select('category')
    .eq('project_id', projectId)
    .not('category', 'is', null);

  if (error) {
    console.error('Error fetching requirement categories:', error);
    throw new Error('Failed to fetch requirement categories');
  }

  // Extract unique categories
  const categories = [...new Set(data.map(req => req.category))].filter(Boolean);

  return categories;
}

/**
 * Create or update a compliance matrix row
 */
export async function saveComplianceRow(data: ComplianceRowData) {
  const { userId } = auth();
  if (!userId) {
    return {
      success: false,
      error: { message: 'You must be signed in' }
    };
  }

  try {
    // Validate the input data
    const validationResult = complianceRowSchema.safeParse(data);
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

    // Check if the row already exists
    let result;

    if (validData.id) {
      // Update existing row
      const { data: updatedRow, error } = await supabase
        .from('compliance_matrix_rows')
        .update({
          compliance_status: validData.compliance_status,
          response_text: validData.response_text,
          assigned_to_id: validData.assigned_to_id,
          compliance_strategy: validData.compliance_strategy,
          evidence_text: validData.evidence_text,
          proposal_section_reference: validData.proposal_section_reference,
          updated_at: new Date().toISOString()
        })
        .eq('id', validData.id)
        .eq('project_id', validData.project_id) // Additional safety check
        .select()
        .single();

      if (error) {
        console.error('Error updating compliance row:', error);
        return {
          success: false,
          error: { message: 'Failed to update compliance information' }
        };
      }

      result = updatedRow;
    } else {
      // Check if a row already exists for this requirement
      const { data: existingRow, error: checkError } = await supabase
        .from('compliance_matrix_rows')
        .select('id')
        .eq('requirement_id', validData.requirement_id)
        .eq('project_id', validData.project_id)
        .maybeSingle();

      if (checkError) {
        console.error('Error checking for existing compliance row:', checkError);
        return {
          success: false,
          error: { message: 'Failed to check for existing compliance information' }
        };
      }

      if (existingRow) {
        // Update the existing row instead
        const { data: updatedRow, error } = await supabase
          .from('compliance_matrix_rows')
          .update({
            compliance_status: validData.compliance_status,
            response_text: validData.response_text,
            assigned_to_id: validData.assigned_to_id,
            compliance_strategy: validData.compliance_strategy,
            evidence_text: validData.evidence_text,
            proposal_section_reference: validData.proposal_section_reference,
            updated_at: new Date().toISOString()
          })
          .eq('id', existingRow.id)
          .select()
          .single();

        if (error) {
          console.error('Error updating compliance row:', error);
          return {
            success: false,
            error: { message: 'Failed to update compliance information' }
          };
        }

        result = updatedRow;
      } else {
        // Create new row
        const { data: newRow, error } = await supabase
          .from('compliance_matrix_rows')
          .insert({
            project_id: validData.project_id,
            requirement_id: validData.requirement_id,
            compliance_status: validData.compliance_status,
            response_text: validData.response_text,
            assigned_to_id: validData.assigned_to_id,
            compliance_strategy: validData.compliance_strategy,
            evidence_text: validData.evidence_text,
            proposal_section_reference: validData.proposal_section_reference,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
          .select()
          .single();

        if (error) {
          console.error('Error creating compliance row:', error);
          return {
            success: false,
            error: { message: 'Failed to create compliance information' }
          };
        }

        result = newRow;
      }
    }

    // Revalidate paths
    revalidatePath(`/app/projects/${validData.project_id}`);
    revalidatePath(`/app/compliance-matrix/${validData.project_id}`);

    return {
      success: true,
      data: result
    };
  } catch (error) {
    console.error('Error saving compliance row:', error);
    return {
      success: false,
      error: { message: error.message || 'An unknown error occurred' }
    };
  }
}

/**
 * Bulk update compliance matrix rows
 */
export async function bulkUpdateComplianceStatus(
  projectId: string,
  requirementIds: string[],
  updates: {
    compliance_status?: string;
    compliance_strategy?: string;
    assigned_to_id?: string;
  }
) {
  const { userId } = auth();
  if (!userId) {
    return {
      success: false,
      error: { message: 'You must be signed in' }
    };
  }

  try {
    // Verify user has access to the project
    const project = await getProject(projectId);
    if (!project) {
      return {
        success: false,
        error: { message: 'Project not found or you do not have access' }
      };
    }

    // Prepare the update object (only include provided fields)
    const updateObj: Record<string, any> = {
      updated_at: new Date().toISOString()
    };

    if (updates.compliance_status) {
      updateObj.compliance_status = updates.compliance_status;
    }

    if (updates.compliance_strategy) {
      updateObj.compliance_strategy = updates.compliance_strategy;
    }

    if (updates.assigned_to_id) {
      updateObj.assigned_to_id = updates.assigned_to_id;
    }

    // First check which requirements already have compliance rows
    const { data: existingRows, error: checkError } = await supabase
      .from('compliance_matrix_rows')
      .select('requirement_id, id')
      .eq('project_id', projectId)
      .in('requirement_id', requirementIds);

    if (checkError) {
      console.error('Error checking existing compliance rows:', checkError);
      return {
        success: false,
        error: { message: 'Failed to check existing compliance rows' }
      };
    }

    // Create a map of requirement ID to compliance row ID
    const existingRowMap = existingRows.reduce((map, row) => {
      map[row.requirement_id] = row.id;
      return map;
    }, {});

    // Split into requirements that need updating vs. creating
    const toUpdate = [];
    const toCreate = [];

    for (const reqId of requirementIds) {
      if (existingRowMap[reqId]) {
        toUpdate.push({
          id: existingRowMap[reqId],
          ...updateObj
        });
      } else {
        toCreate.push({
          project_id: projectId,
          requirement_id: reqId,
          ...updateObj,
          // If creating a new row, ensure compliance_status is set
          compliance_status: updates.compliance_status || 'not_started',
          created_at: new Date().toISOString()
        });
      }
    }

    // Perform updates in batches if needed
    if (toUpdate.length > 0) {
      const { error: updateError } = await supabase
        .from('compliance_matrix_rows')
        .upsert(toUpdate);

      if (updateError) {
        console.error('Error updating compliance rows:', updateError);
        return {
          success: false,
          error: { message: 'Failed to update compliance rows' }
        };
      }
    }

    // Perform creates in batches if needed
    if (toCreate.length > 0) {
      const { error: createError } = await supabase
        .from('compliance_matrix_rows')
        .insert(toCreate);

      if (createError) {
        console.error('Error creating compliance rows:', createError);
        return {
          success: false,
          error: { message: 'Failed to create compliance rows' }
        };
      }
    }

    // Revalidate paths
    revalidatePath(`/app/projects/${projectId}`);
    revalidatePath(`/app/compliance-matrix/${projectId}`);

    return {
      success: true,
      stats: {
        updated: toUpdate.length,
        created: toCreate.length
      }
    };
  } catch (error) {
    console.error('Error performing bulk update:', error);
    return {
      success: false,
      error: { message: error.message || 'An unknown error occurred' }
    };
  }
}
