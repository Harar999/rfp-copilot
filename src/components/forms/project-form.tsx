'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { projectSchema } from '@/app/api/actions/projects';
import { type Project } from '@/types/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { createProject, updateProject } from '@/app/api/actions/projects';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

export type ProjectFormValues = {
  name: string;
  description?: string;
  client_name: string;
  client_website?: string;
  status: 'draft' | 'active' | 'submitted' | 'won' | 'lost' | 'cancelled' | 'archived';
  opportunity_size?: number;
  currency?: string;
  due_date?: string;
};

interface ProjectFormProps {
  project?: Project;
  onSuccess?: (project: Project) => void;
}

export function ProjectForm({ project, onSuccess }: ProjectFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: project ? {
      name: project.name,
      description: project.description || '',
      client_name: project.client_name,
      client_website: project.client_website || '',
      status: project.status,
      opportunity_size: project.opportunity_size || undefined,
      currency: project.currency || 'USD',
      due_date: project.due_date ? new Date(project.due_date).toISOString().split('T')[0] : undefined,
    } : {
      name: '',
      description: '',
      client_name: '',
      client_website: '',
      status: 'draft',
      currency: 'USD',
    },
  });

  const statusOptions = [
    { value: 'draft', label: 'Draft' },
    { value: 'active', label: 'Active' },
    { value: 'submitted', label: 'Submitted' },
    { value: 'won', label: 'Won' },
    { value: 'lost', label: 'Lost' },
    { value: 'cancelled', label: 'Cancelled' },
    { value: 'archived', label: 'Archived' },
  ];

  const currencyOptions = [
    { value: 'USD', label: 'USD ($)' },
    { value: 'EUR', label: 'EUR (€)' },
    { value: 'GBP', label: 'GBP (£)' },
    { value: 'CAD', label: 'CAD ($)' },
    { value: 'AUD', label: 'AUD ($)' },
    { value: 'JPY', label: 'JPY (¥)' },
  ];

  const watchedStatus = watch('status');

  async function onSubmit(data: ProjectFormValues) {
    try {
      setIsSubmitting(true);

      // Convert opportunity_size to number if provided
      if (data.opportunity_size && typeof data.opportunity_size === 'string') {
        data.opportunity_size = parseFloat(data.opportunity_size as unknown as string);
      }

      const result = project
        ? await updateProject(project.id, data)
        : await createProject(data);

      if (result.success) {
        toast({
          title: project ? 'Project updated' : 'Project created',
          description: `Successfully ${project ? 'updated' : 'created'} project "${result.data.name}"`,
          variant: 'default',
        });

        if (onSuccess) {
          onSuccess(result.data);
        } else {
          router.push(`/app/projects/${result.data.id}`);
        }

        if (!project) {
          reset(); // Reset form after creating a new project
        }
      } else {
        throw new Error(result.error?.message || 'Something went wrong');
      }
    } catch (error) {
      console.error('Form submission error:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to save project. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="space-y-4">
        <div>
          <label htmlFor="name" className="block text-sm font-medium mb-1">
            Project Name *
          </label>
          <Input
            id="name"
            placeholder="Enter project name"
            {...register('name')}
            className={errors.name ? 'border-red-500' : ''}
          />
          {errors.name && (
            <p className="text-red-500 text-sm mt-1">{errors.name.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="client_name" className="block text-sm font-medium mb-1">
            Client Name *
          </label>
          <Input
            id="client_name"
            placeholder="Enter client name"
            {...register('client_name')}
            className={errors.client_name ? 'border-red-500' : ''}
          />
          {errors.client_name && (
            <p className="text-red-500 text-sm mt-1">{errors.client_name.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="client_website" className="block text-sm font-medium mb-1">
            Client Website
          </label>
          <Input
            id="client_website"
            placeholder="https://example.com"
            {...register('client_website')}
            className={errors.client_website ? 'border-red-500' : ''}
          />
          {errors.client_website && (
            <p className="text-red-500 text-sm mt-1">{errors.client_website.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="status" className="block text-sm font-medium mb-1">
              Status *
            </label>
            <Select
              defaultValue={project?.status || 'draft'}
              onValueChange={(value) => setValue('status', value as any)}
            >
              <SelectTrigger className={errors.status ? 'border-red-500' : ''}>
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.status && (
              <p className="text-red-500 text-sm mt-1">{errors.status.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="due_date" className="block text-sm font-medium mb-1">
              Due Date
            </label>
            <Input
              id="due_date"
              type="date"
              {...register('due_date')}
              className={errors.due_date ? 'border-red-500' : ''}
            />
            {errors.due_date && (
              <p className="text-red-500 text-sm mt-1">{errors.due_date.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="opportunity_size" className="block text-sm font-medium mb-1">
              Opportunity Size
            </label>
            <Input
              id="opportunity_size"
              type="number"
              placeholder="0.00"
              step="0.01"
              min="0"
              {...register('opportunity_size')}
              className={errors.opportunity_size ? 'border-red-500' : ''}
            />
            {errors.opportunity_size && (
              <p className="text-red-500 text-sm mt-1">{errors.opportunity_size.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="currency" className="block text-sm font-medium mb-1">
              Currency
            </label>
            <Select
              defaultValue={project?.currency || 'USD'}
              onValueChange={(value) => setValue('currency', value)}
            >
              <SelectTrigger className={errors.currency ? 'border-red-500' : ''}>
                <SelectValue placeholder="Select currency" />
              </SelectTrigger>
              <SelectContent>
                {currencyOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.currency && (
              <p className="text-red-500 text-sm mt-1">{errors.currency.message}</p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="description" className="block text-sm font-medium mb-1">
            Description
          </label>
          <Textarea
            id="description"
            placeholder="Enter project description"
            {...register('description')}
            className={`min-h-32 ${errors.description ? 'border-red-500' : ''}`}
          />
          {errors.description && (
            <p className="text-red-500 text-sm mt-1">{errors.description.message}</p>
          )}
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {project ? 'Update Project' : 'Create Project'}
        </Button>
      </div>
    </form>
  );
}
