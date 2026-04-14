import { useForm } from '@tanstack/react-form'

import { z } from 'zod'
import { toast } from 'sonner'
import { authClient } from '@traefik-manage/auth/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

const organizationFormSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  slug: z.string().min(1, 'Slug is required'),
})

interface OrganizationGeneralFormProps {
  defaultValues: {
    name: string
    slug: string
  }
  organizationId: string
}

export function OrganizationGeneralForm({
  defaultValues,
  organizationId,
}: OrganizationGeneralFormProps) {
  const form = useForm({
    defaultValues,
    validators: {
      onChange: organizationFormSchema,
    },
    onSubmit: async ({ value }) => {
      try {
        await authClient.organization.update({
          organizationId,
          data: {
            name: value.name,
            slug: value.slug,
          },
        })
        toast.success('Organization updated successfully')
      } catch (error) {
        toast.error('Failed to update organization')
        console.error(error)
      }
    },
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Organization Name</CardTitle>
        <CardDescription>
          This is your organization's visible name and unique slug.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          id="organization-form"
          onSubmit={(e) => {
            e.preventDefault()
            e.stopPropagation()
            form.handleSubmit()
          }}
          className="space-y-4"
        >
          <div className="space-y-2">
            <form.Field
              name="name"
              children={(field) => (
                <>
                  <Label htmlFor={field.name}>Display Name</Label>
                  <Input
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                  {field.state.meta.errors ? (
                    <p className="text-sm text-destructive">
                      {field.state.meta.errors.join(', ')}
                    </p>
                  ) : null}
                </>
              )}
            />
          </div>
          <div className="space-y-2">
            <form.Field
              name="slug"
              children={(field) => (
                <>
                  <Label htmlFor={field.name}>Slug</Label>
                  <Input
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                  {field.state.meta.errors ? (
                    <p className="text-sm text-destructive">
                      {field.state.meta.errors.join(', ')}
                    </p>
                  ) : null}
                </>
              )}
            />
          </div>
        </form>
      </CardContent>
      <CardFooter className="flex justify-end border-t px-6 py-4">
        <form.Subscribe
          selector={(state) => [state.canSubmit, state.isSubmitting]}
          children={([canSubmit, isSubmitting]) => (
            <Button
              type="submit"
              form="organization-form"
              disabled={!canSubmit}
            >
              {isSubmitting ? 'Saving...' : 'Save'}
            </Button>
          )}
        />
      </CardFooter>
    </Card>
  )
}
