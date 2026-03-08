import { Ionicons } from '@expo/vector-icons';
import { Button, Surface, TextField, Input, Spinner } from 'heroui-native';
import { useCallback, useEffect, useState } from 'react';
import { View, Text, Alert } from 'react-native';

import { authClient } from '@/lib/auth-client';
import { orpc } from '@/lib/orpc-client';

type Playbook = {
  id: string;
  title: string;
  description: string | null;
};

const getErrorMessage = (error: unknown, fallback: string) => {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallback;
};

export function TodoList() {
  const { data: session } = authClient.useSession();
  const activeOrganizationIdFromSession =
    (session as { session?: { activeOrganizationId?: string | null } } | undefined)?.session
      ?.activeOrganizationId ?? null;

  const [organizationId, setOrganizationId] = useState<string | null>(
    activeOrganizationIdFromSession,
  );
  const [isResolvingOrganization, setIsResolvingOrganization] = useState(false);
  const [playbooks, setPlaybooks] = useState<Playbook[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newTodoText, setNewTodoText] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<'archive' | 'delete' | null>(null);

  const loadPlaybooks = useCallback(async () => {
    if (!organizationId) {
      setPlaybooks([]);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const playbooks = await orpc.playbooks.listByOrganization({
        organizationId,
        includeArchived: false,
      });
      setPlaybooks(playbooks as Playbook[]);
    } catch (loadError) {
      setError(getErrorMessage(loadError, 'Failed to load playbooks'));
    } finally {
      setIsLoading(false);
    }
  }, [organizationId]);

  useEffect(() => {
    if (activeOrganizationIdFromSession) {
      setOrganizationId(activeOrganizationIdFromSession);
      return;
    }

    if (!session?.user?.id) {
      setOrganizationId(null);
      setPlaybooks([]);
      return;
    }

    let isMounted = true;

    const resolveActiveOrganization = async () => {
      setIsResolvingOrganization(true);
      setError(null);

      try {
        const response = await orpc.members.listByActiveOrg({ page: 1, limit: 1 });
        const resolvedOrgId = response.members?.[0]?.organizationId ?? null;
        if (isMounted) {
          setOrganizationId(resolvedOrgId);
        }
      } catch (resolveError) {
        if (isMounted) {
          setError(getErrorMessage(resolveError, 'Failed to resolve active organization'));
        }
      } finally {
        if (isMounted) {
          setIsResolvingOrganization(false);
        }
      }
    };

    resolveActiveOrganization();

    return () => {
      isMounted = false;
    };
  }, [activeOrganizationIdFromSession, session?.user?.id]);

  useEffect(() => {
    loadPlaybooks();
  }, [loadPlaybooks]);

  // Handlers
  const handleAddTodo = async () => {
    const text = newTodoText.trim();
    if (!text || !organizationId || isAdding) return;

    setIsAdding(true);
    try {
      await orpc.playbooks.create({
        organizationId,
        title: text,
      });
      setNewTodoText('');
      await loadPlaybooks();
    } catch (createError) {
      Alert.alert('Error', getErrorMessage(createError, 'Failed to create playbook'));
    } finally {
      setIsAdding(false);
    }
  };

  const handleArchiveTodo = async (id: string) => {
    if (!organizationId || busyId) return;

    setBusyId(id);
    setBusyAction('archive');
    try {
      await orpc.playbooks.archive({
        organizationId,
        playbookId: id,
      });
      await loadPlaybooks();
    } catch (archiveError) {
      Alert.alert('Error', getErrorMessage(archiveError, 'Failed to archive playbook'));
    } finally {
      setBusyId(null);
      setBusyAction(null);
    }
  };

  const handleDeleteTodo = (id: string) => {
    if (!organizationId) return;

    Alert.alert('Delete Playbook', 'Are you sure you want to delete this playbook?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          if (busyId) return;

          setBusyId(id);
          setBusyAction('delete');
          try {
            await orpc.playbooks.remove({
              organizationId,
              playbookId: id,
            });
            await loadPlaybooks();
          } catch (deleteError) {
            Alert.alert('Error', getErrorMessage(deleteError, 'Failed to delete playbook'));
          } finally {
            setBusyId(null);
            setBusyAction(null);
          }
        },
      },
    ]);
  };

  return (
    <View className="gap-3">
      <Text className="text-foreground text-xl font-semibold">Playbooks</Text>

      {/* Add Todo Input */}
      <Surface variant="secondary" className="p-3 rounded-lg">
        <View className="flex-row items-center gap-2">
          <View className="flex-1">
            <TextField>
              <Input
                value={newTodoText}
                onChangeText={setNewTodoText}
                placeholder="Create a playbook..."
                onSubmitEditing={handleAddTodo}
                returnKeyType="done"
                editable={!isAdding && !!organizationId}
              />
            </TextField>
          </View>
          <Button
            isIconOnly
            isDisabled={!newTodoText.trim() || isAdding || !organizationId}
            onPress={handleAddTodo}
            size="sm"
          >
            {isAdding ? (
              <Spinner size="sm" />
            ) : (
              <Ionicons name="add" size={20} />
            )}
          </Button>
        </View>
      </Surface>

      {isResolvingOrganization && (
        <Surface variant="secondary" className="items-center justify-center py-6 rounded-lg">
          <Spinner size="sm" />
        </Surface>
      )}

      {!isResolvingOrganization && !organizationId && (
        <Surface variant="secondary" className="items-center justify-center py-6 rounded-lg">
          <Text className="text-foreground/70 text-sm text-center">
            No active organization found. Create or switch organizations first.
          </Text>
        </Surface>
      )}

      {error && (
        <Surface variant="secondary" className="p-3 rounded-lg gap-2">
          <Text className="text-red-500 text-sm">{error}</Text>
          <Button onPress={loadPlaybooks} size="sm" variant="ghost">
            <Text>Retry</Text>
          </Button>
        </Surface>
      )}

      {isLoading && organizationId && (
        <Surface variant="secondary" className="items-center justify-center py-6 rounded-lg">
          <Spinner size="sm" />
        </Surface>
      )}

      {/* Empty State */}
      {!isLoading && organizationId && playbooks.length === 0 && (
        <Surface variant="secondary" className="items-center justify-center py-6 rounded-lg">
          <Text className="text-foreground/50 text-sm">No playbooks yet</Text>
        </Surface>
      )}

      {/* Todos List */}
      {playbooks.length > 0 && (
        <View className="gap-2">
          {playbooks.map((playbook) => (
            <Surface key={playbook.id} variant="secondary" className="p-3 rounded-lg">
              <View className="flex-row items-center gap-2">
                <View className="flex-1">
                  <Text className="text-sm text-foreground">{playbook.title}</Text>
                  {playbook.description && (
                    <Text className="text-xs text-foreground/70">{playbook.description}</Text>
                  )}
                </View>
                <Button
                  size="sm"
                  variant="ghost"
                  isDisabled={busyId === playbook.id}
                  onPress={() => handleArchiveTodo(playbook.id)}
                >
                  {busyId === playbook.id && busyAction === 'archive' ? (
                    <Spinner size="sm" />
                  ) : (
                    <Text>Archive</Text>
                  )}
                </Button>
                <Button
                  isIconOnly
                  variant="ghost"
                  isDisabled={busyId === playbook.id}
                  onPress={() => handleDeleteTodo(playbook.id)}
                  size="sm"
                >
                  {busyId === playbook.id && busyAction === 'delete' ? (
                    <Spinner size="sm" />
                  ) : (
                    <Ionicons name="trash-outline" size={16} />
                  )}
                </Button>
              </View>
            </Surface>
          ))}
        </View>
      )}
    </View>
  );
}
