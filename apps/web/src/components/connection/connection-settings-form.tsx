import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { orpc } from '@/lib/orpc'
import { adminClient } from '@/lib/admin-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { CheckCircle, XCircle, Loader2 } from 'lucide-react'

export function ConnectionSettingsForm({ organizationId }: { organizationId: string }) {
  const queryClient = useQueryClient()

  const { data: settings, isPending } = useQuery(
    orpc.connection.getSettings.queryOptions({
      input: { organizationId },
    }),
  )

  const [traefikApiUrl, setTraefikApiUrl] = useState('')
  const [configDirPath, setConfigDirPath] = useState('')
  const [initialized, setInitialized] = useState(false)

  // Sync form state from server data once loaded
  if (settings && !initialized) {
    setTraefikApiUrl(settings.traefikApiUrl)
    setConfigDirPath(settings.configDirPath)
    setInitialized(true)
  }

  const updateMutation = useMutation({
    mutationFn: (data: { traefikApiUrl?: string; configDirPath?: string }) =>
      adminClient.connection.updateSettings({ organizationId, ...data }),
    onSuccess: () => {
      toast.success('Connection settings saved')
      queryClient.invalidateQueries({ queryKey: orpc.connection.getSettings.queryOptions({ input: { organizationId } }).queryKey })
    },
    onError: (err) => toast.error(err.message),
  })

  const testMutation = useMutation({
    mutationFn: () => adminClient.connection.testConnection({ organizationId }),
  })

  const handleSave = () => {
    updateMutation.mutate({ traefikApiUrl, configDirPath })
  }

  const handleTest = () => {
    testMutation.mutate()
  }

  if (isPending) {
    return <div className="text-sm text-muted-foreground">Loading settings...</div>
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>API Connection</CardTitle>
        <CardDescription>
          The URL of your Traefik instance's API endpoint (e.g. http://traefik:8080).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="traefik-api-url">Traefik API URL</Label>
          <div className="flex gap-2">
            <Input
              id="traefik-api-url"
              placeholder="http://traefik:8080"
              value={traefikApiUrl}
              onChange={(e) => setTraefikApiUrl(e.target.value)}
            />
            <Button
              variant="outline"
              onClick={handleTest}
              disabled={testMutation.isPending || !traefikApiUrl}
            >
              {testMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                'Test'
              )}
            </Button>
          </div>
          {testMutation.data && (
            <div className="flex items-center gap-2 text-sm">
              {testMutation.data.success ? (
                <>
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <span className="text-green-600">Connected successfully</span>
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4 text-red-500" />
                  <span className="text-red-600">{testMutation.data.error}</span>
                </>
              )}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="config-dir">Config Directory Path</Label>
          <Input
            id="config-dir"
            placeholder="/config/dynamic"
            value={configDirPath}
            onChange={(e) => setConfigDirPath(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Path to the Traefik file provider directory (for reading .yml dynamic configs).
          </p>
        </div>

        <Button
          onClick={handleSave}
          disabled={updateMutation.isPending}
        >
          {updateMutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
          ) : null}
          Save Settings
        </Button>
      </CardContent>
    </Card>
  )
}
