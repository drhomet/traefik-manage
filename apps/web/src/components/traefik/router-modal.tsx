import { useState, useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { orpc } from '@/lib/orpc'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Loader2, Trash2, AlertCircle, FilePlus } from 'lucide-react'
import type { Router } from '@traefik-manage/traefik'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface RouterModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  organizationId: string
  /** If provided, we're in edit mode */
  router?: Router
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function RouterModal({ open, onOpenChange, organizationId, router }: RouterModalProps) {
  const queryClient = useQueryClient()
  const isEdit = !!router

  // Fetch available config files
  const { data: configData } = useQuery(
    orpc.traefik.configFiles.queryOptions({
      input: { organizationId },
      enabled: open,
    }),
  )

  // Form state
  const [routerName, setRouterName] = useState('')
  const [hostname, setHostname] = useState('')
  const [entryPoints, setEntryPoints] = useState<string[]>(['http'])
  const [serviceName, setServiceName] = useState('')
  const [serviceUrl, setServiceUrl] = useState('')
  const [middlewares, setMiddlewares] = useState('')
  const [certResolver, setCertResolver] = useState('')
  const [fileName, setFileName] = useState('')
  const [newFileName, setNewFileName] = useState('')
  const [isNewFile, setIsNewFile] = useState(false)
  const [error, setError] = useState('')

  // Populate form when editing
  useEffect(() => {
    if (router && open) {
      setRouterName(router.name)
      // Extract hostname from rule like Host(`foo.com`)
      const match = router.rule.match(/Host\(`([^`]+)`\)/)
      setHostname(match?.[1] ?? router.rule)
      setEntryPoints(router.entryPoints)
      setServiceName(router.service)
      setServiceUrl(router.backendUrls[0] ?? '')
      setMiddlewares(router.middlewares.join(', '))
      setCertResolver(router.certResolver ?? '')
      // Extract filename from sourceFile path
      setFileName(router.sourceFile?.split('/').pop() ?? '')
    } else if (!router && open) {
      setRouterName('')
      setHostname('')
      setEntryPoints(['http'])
      setServiceName('')
      setServiceUrl('')
      setMiddlewares('')
      setCertResolver('')
      const files = configData?.files ?? []
      if (files.length > 0) {
        setFileName(files[0])
        setIsNewFile(false)
      } else {
        // No files yet — default to traefik-manage.yml, it'll be created automatically
        setFileName('')
        setNewFileName('traefik-manage.yml')
        setIsNewFile(true)
      }
      setError('')
    }
  }, [router, open, configData])

  // Auto-generate service name from router name, sanitize spaces → dashes
  const handleRouterNameChange = (raw: string) => {
    const name = raw.replace(/\s+/g, '-').toLowerCase()
    setRouterName(name)
    if (!isEdit && (!serviceName || serviceName === routerName)) {
      setServiceName(name)
    }
  }

  // Build Host() rule from hostname
  const rule = hostname ? `Host(\`${hostname}\`)` : ''

  const invalidate = () => {
    queryClient.invalidateQueries({
      queryKey: orpc.traefik.routers.queryOptions({ input: { organizationId } }).queryKey,
    })
    queryClient.invalidateQueries({
      queryKey: orpc.traefik.services.queryOptions({ input: { organizationId } }).queryKey,
    })
    queryClient.invalidateQueries({
      queryKey: orpc.traefik.summary.queryOptions({ input: { organizationId } }).queryKey,
    })
  }

  const addMutation = useMutation(
    orpc.traefik.addRouter.mutationOptions({
      onSuccess: () => {
        invalidate()
        onOpenChange(false)
      },
      onError: (err) => setError(err.message),
    }),
  )

  const updateMutation = useMutation(
    orpc.traefik.updateRouter.mutationOptions({
      onSuccess: () => {
        invalidate()
        onOpenChange(false)
      },
      onError: (err) => setError(err.message),
    }),
  )

  const deleteMutation = useMutation(
    orpc.traefik.deleteRouter.mutationOptions({
      onSuccess: () => {
        invalidate()
        onOpenChange(false)
      },
      onError: (err) => setError(err.message),
    }),
  )

  const isPending = addMutation.isPending || updateMutation.isPending || deleteMutation.isPending

  // Resolve the actual file name (existing selection or new file input)
  const resolvedFileName = isNewFile
    ? (newFileName.endsWith('.yml') || newFileName.endsWith('.yaml') ? newFileName : newFileName ? `${newFileName}.yml` : '')
    : fileName

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!resolvedFileName) {
      setError('Please select or name a config file')
      return
    }
    if (!routerName || !hostname || !serviceUrl) {
      setError('Router name, hostname, and backend URL are required')
      return
    }

    const mws = middlewares
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    if (isEdit) {
      updateMutation.mutate({
        organizationId,
        fileName: resolvedFileName,
        originalName: router!.name,
        routerName,
        rule,
        entryPoints,
        serviceName,
        serviceUrl,
        middlewares: mws,
        certResolver: certResolver || undefined,
      })
    } else {
      addMutation.mutate({
        organizationId,
        fileName: resolvedFileName,
        routerName,
        rule,
        entryPoints,
        serviceName,
        serviceUrl,
        middlewares: mws,
        certResolver: certResolver || undefined,
      })
    }
  }

  const handleDelete = () => {
    if (!router || !fileName) return
    if (!confirm(`Delete router "${router.name}" and its orphaned service?`)) return

    deleteMutation.mutate({
      organizationId,
      fileName,
      routerName: router.name,
      deleteOrphanedService: true,
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Router' : 'Add Router'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Update the router and its backend service.'
              : 'Create a new router and service in a YAML config file.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Config file selector */}
          {!isEdit && (
            <div className="space-y-1.5">
              <Label>Config File</Label>
              <div className="flex gap-1.5 flex-wrap items-center">
                {(configData?.files ?? []).map((file) => (
                  <Badge
                    key={file}
                    variant={!isNewFile && fileName === file ? 'default' : 'outline'}
                    className="cursor-pointer"
                    onClick={() => {
                      setFileName(file)
                      setIsNewFile(false)
                    }}
                  >
                    {file}
                  </Badge>
                ))}
                <Badge
                  variant={isNewFile ? 'default' : 'outline'}
                  className="cursor-pointer"
                  onClick={() => setIsNewFile(true)}
                >
                  <FilePlus className="h-3 w-3 mr-1" />
                  New file
                </Badge>
              </div>
              {isNewFile && (
                <Input
                  placeholder="myapp.yml"
                  value={newFileName}
                  onChange={(e) => setNewFileName(e.target.value)}
                  className="mt-1.5"
                />
              )}
            </div>
          )}

          {isEdit && (
            <div className="space-y-1.5">
              <Label>Config File</Label>
              <Badge variant="secondary">{fileName}</Badge>
            </div>
          )}

          {/* Router name */}
          <div className="space-y-1.5">
            <Label htmlFor="routerName">Router Name</Label>
            <Input
              id="routerName"
              placeholder="myapp-internal"
              value={routerName}
              onChange={(e) => handleRouterNameChange(e.target.value)}
            />
          </div>

          {/* Hostname */}
          <div className="space-y-1.5">
            <Label htmlFor="hostname">Hostname</Label>
            <Input
              id="hostname"
              placeholder="myapp.homet"
              value={hostname}
              onChange={(e) => setHostname(e.target.value)}
            />
            {hostname && (
              <p className="text-xs text-muted-foreground font-mono">
                Rule: Host(`{hostname}`)
              </p>
            )}
          </div>

          {/* URL */}
          <div className="space-y-1.5">
            <Label htmlFor="serviceUrl">URL</Label>
            <Input
              id="serviceUrl"
              placeholder="http://192.168.0.100:8080"
              value={serviceUrl}
              onChange={(e) => setServiceUrl(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">The backend server address (IP:port)</p>
          </div>

          {/* Service name */}
          <div className="space-y-1.5">
            <Label htmlFor="serviceName">Service Name</Label>
            <Input
              id="serviceName"
              placeholder="myapp-service"
              value={serviceName}
              onChange={(e) => setServiceName(e.target.value)}
            />
          </div>

          {/* Entry points */}
          <div className="space-y-1.5">
            <Label>Entry Points</Label>
            <div className="flex gap-2">
              {['http', 'https'].map((ep) => (
                <Badge
                  key={ep}
                  variant={entryPoints.includes(ep) ? 'default' : 'outline'}
                  className="cursor-pointer"
                  onClick={() => {
                    setEntryPoints((prev) =>
                      prev.includes(ep) ? prev.filter((e) => e !== ep) : [...prev, ep],
                    )
                  }}
                >
                  {ep}
                </Badge>
              ))}
            </div>
          </div>

          {/* TLS / Cert Resolver */}
          {entryPoints.includes('https') && (
            <div className="space-y-1.5">
              <Label htmlFor="certResolver">Cert Resolver</Label>
              <Input
                id="certResolver"
                placeholder="cloudflare"
                value={certResolver}
                onChange={(e) => setCertResolver(e.target.value)}
              />
            </div>
          )}

          {/* Middlewares */}
          <div className="space-y-1.5">
            <Label htmlFor="middlewares">Middlewares</Label>
            <Input
              id="middlewares"
              placeholder="redirect-to-https, authelia-auth"
              value={middlewares}
              onChange={(e) => setMiddlewares(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">Comma-separated middleware names</p>
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 text-sm text-destructive">
              <AlertCircle className="h-4 w-4" />
              {error}
            </div>
          )}

          {/* Actions */}
          <DialogFooter className="flex-row justify-between sm:justify-between">
            {isEdit && router?.source === 'file' && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={handleDelete}
                disabled={isPending}
              >
                {deleteMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-1" />
                ) : (
                  <Trash2 className="h-4 w-4 mr-1" />
                )}
                Delete
              </Button>
            )}
            <div className="flex gap-2 ml-auto">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin mr-1" />}
                {isEdit ? 'Save' : 'Add Router'}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
