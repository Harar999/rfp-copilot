import { createClient } from '@supabase/supabase-js';
import type { Tables } from '@/types/supabase';

/**
 * Supabase client configuration
 * In a production environment, these values would be stored in environment variables
 */
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// Initialize the Supabase client with types from our schema
export const supabase = createClient<Tables>(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

/**
 * Secure server-side admin client
 * This should only be used in server components or server actions
 * NEVER expose this client to the browser
 */
export function getSupabaseAdmin() {
  // Get service role key from environment variable
  // This key has admin privileges and can bypass RLS policies
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!serviceRoleKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not defined');
  }

  return createClient<Tables>(
    supabaseUrl,
    serviceRoleKey,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );
}

/**
 * Error handler for Supabase operations
 */
export function handleSupabaseError<T>(error: any, operation: string): null {
  console.error(`Error during ${operation}:`, error);
  return null;
}

/**
 * Generate a UUID for database records
 */
export function generateUuid(): string {
  return crypto.randomUUID();
}

/**
 * Storage utilities
 */
export const storage = {
  // Upload a file to Supabase storage
  async uploadFile(bucket: string, filePath: string, file: File) {
    try {
      const { data, error } = await supabase.storage.from(bucket).upload(filePath, file);
      if (error) throw error;
      return data.path;
    } catch (error) {
      return handleSupabaseError(error, `upload file to ${bucket}/${filePath}`);
    }
  },

  // Get a public URL for a file
  getPublicUrl(bucket: string, filePath: string) {
    const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
    return data.publicUrl;
  },

  // Delete a file from storage
  async deleteFile(bucket: string, filePath: string) {
    try {
      const { error } = await supabase.storage.from(bucket).remove([filePath]);
      if (error) throw error;
      return true;
    } catch (error) {
      handleSupabaseError(error, `delete file from ${bucket}/${filePath}`);
      return false;
    }
  }
};

/**
 * Example function to get user data from Supabase with type safety
 */
export async function getUserData(userId: string): Promise<Tables['user_profiles'] | null> {
  try {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) throw error;

    return data as Tables['user_profiles'] | null;
  } catch (error) {
    return handleSupabaseError(error, 'fetch user data');
  }
}

/**
 * Example function to fetch RFP data from Supabase with type safety
 */
export async function getRFPs(userId: string): Promise<Tables['rfps'][]> {
  try {
    const { data, error } = await supabase
      .from('rfps')
      .select('*')
      .eq('user_id', userId);

    if (error) throw error;

    return (data as Tables['rfps'][]) || [];
  } catch (error) {
    handleSupabaseError(error, 'fetch RFPs');
    return [];
  }
}

// Add more Supabase-related functions as needed
