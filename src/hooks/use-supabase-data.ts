'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase/client';
import { useSupabase } from '@/providers/supabase-provider';

type Query<T> = {
  table: string;
  select?: string;
  filter?: Record<string, any>;
  order?: { column: string; ascending: boolean };
  limit?: number;
  single?: boolean;
};

/**
 * Custom hook for fetching data from Supabase with reactive updates
 *
 * @param query Configuration for the query
 * @returns Loading state, data, error, and a refetch function
 */
export function useSupabaseQuery<T>(query: Query<T>) {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  // Function to fetch data
  const fetchData = async () => {
    setIsLoading(true);
    setError(null);

    try {
      let queryBuilder = supabase
        .from(query.table)
        .select(query.select || '*');

      // Apply filters if provided
      if (query.filter) {
        Object.entries(query.filter).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            queryBuilder = queryBuilder.eq(key, value);
          }
        });
      }

      // Apply ordering if provided
      if (query.order) {
        queryBuilder = queryBuilder.order(
          query.order.column,
          { ascending: query.order.ascending }
        );
      }

      // Apply limit if provided
      if (query.limit) {
        queryBuilder = queryBuilder.limit(query.limit);
      }

      // Fetch as single item or array
      const { data: result, error } = query.single
        ? await queryBuilder.single()
        : await queryBuilder;

      if (error) {
        throw error;
      }

      setData(result as any);
    } catch (err) {
      console.error('Error fetching data from Supabase:', err);
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch data on mount and when query changes
  useEffect(() => {
    fetchData();

    // Set up realtime subscription if not a single query
    if (!query.single) {
      const channel = supabase
        .channel(`changes_to_${query.table}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: query.table,
          },
          () => {
            // Refetch data when table changes
            fetchData();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [
    query.table,
    query.select,
    JSON.stringify(query.filter),
    JSON.stringify(query.order),
    query.limit,
    query.single,
  ]);

  return { data, isLoading, error, refetch: fetchData };
}

/**
 * Hook for fetching projects for the current organization
 */
export function useProjects() {
  const { organization } = useSupabase();

  return useSupabaseQuery({
    table: 'projects',
    filter: organization ? { organization_id: organization.id } : undefined,
    order: { column: 'created_at', ascending: false },
  });
}

/**
 * Hook for fetching RFPs for a specific project
 */
export function useRFPs(projectId?: string) {
  return useSupabaseQuery({
    table: 'rfps',
    filter: projectId ? { project_id: projectId } : undefined,
    order: { column: 'created_at', ascending: false },
  });
}

/**
 * Hook for fetching requirements for a specific RFP
 */
export function useRequirements(rfpId?: string) {
  return useSupabaseQuery({
    table: 'requirements',
    filter: rfpId ? { rfp_id: rfpId } : undefined,
    order: { column: 'requirement_id', ascending: true },
  });
}

/**
 * Hook for fetching compliance matrix items for a project
 */
export function useComplianceMatrix(projectId?: string) {
  return useSupabaseQuery({
    table: 'compliance_items',
    select: `*, requirement:requirements(*)`,
    filter: projectId ? { project_id: projectId } : undefined,
  });
}

/**
 * Hook for fetching proposal drafts for a project
 */
export function useProposalDrafts(projectId?: string) {
  return useSupabaseQuery({
    table: 'proposal_drafts',
    select: `*, author:user_profiles(id, full_name, avatar_url)`,
    filter: projectId ? { project_id: projectId } : undefined,
    order: { column: 'created_at', ascending: false },
  });
}

/**
 * Hook for fetching reviews for a draft
 */
export function useReviews(draftId?: string) {
  return useSupabaseQuery({
    table: 'reviews',
    select: `*, reviewer:user_profiles(id, full_name, avatar_url)`,
    filter: draftId ? { draft_id: draftId } : undefined,
  });
}

/**
 * Hook for fetching pending reviews assigned to the current user
 */
export function usePendingReviews() {
  const { userProfile } = useSupabase();

  return useSupabaseQuery({
    table: 'reviews',
    select: `*, draft:proposal_drafts(id, title, project_id, author_id)`,
    filter: userProfile ? { reviewer_id: userProfile.id, status: 'pending' } : undefined,
    order: { column: 'created_at', ascending: false },
  });
}
