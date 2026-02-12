import { Ionicons } from '@expo/vector-icons';
import { api } from '@quiz-hustlers/backend/convex/_generated/api';
import type { Id } from '@quiz-hustlers/backend/convex/_generated/dataModel';
import { useMutation, useQuery } from 'convex/react';
import { Button, Checkbox, Surface, TextField, Input, Spinner } from 'heroui-native';
import { useState } from 'react';
import { View, Text, Alert } from 'react-native';

export function TodoList() {
  const [newTodoText, setNewTodoText] = useState("");
  const [isAdding, setIsAdding] = useState(false);

  // Queries and Mutations
  const todos = useQuery(api.todos.queries.list);
  const createTodoMutation = useMutation(api.todos.mutations.create);
  const toggleTodoMutation = useMutation(api.todos.mutations.toggle);
  const deleteTodoMutation = useMutation(api.todos.mutations.remove);

  // Handlers
  const handleAddTodo = async () => {
    const text = newTodoText.trim();
    if (!text || isAdding) return;

    setIsAdding(true);
    try {
      await createTodoMutation({ text });
      setNewTodoText("");
    } finally {
      setIsAdding(false);
    }
  };

  const handleToggleTodo = (id: Id<"todos">) => {
    toggleTodoMutation({ id });
  };

  const handleDeleteTodo = (id: Id<"todos">) => {
    Alert.alert("Delete Todo", "Are you sure you want to delete this todo?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => deleteTodoMutation({ id }),
      },
    ]);
  };

  return (
    <View className="gap-3">
      <Text className="text-foreground text-xl font-semibold">Tasks</Text>

      {/* Add Todo Input */}
      <Surface variant="secondary" className="p-3 rounded-lg">
        <View className="flex-row items-center gap-2">
          <View className="flex-1">
            <TextField>
              <Input
                value={newTodoText}
                onChangeText={setNewTodoText}
                placeholder="Add a new task..."
                onSubmitEditing={handleAddTodo}
                returnKeyType="done"
                editable={!isAdding}
              />
            </TextField>
          </View>
          <Button
            isIconOnly
            isDisabled={!newTodoText.trim() || isAdding}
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

      {/* Empty State */}
      {todos && todos.length === 0 && (
        <Surface variant="secondary" className="items-center justify-center py-6 rounded-lg">
          <Text className="text-foreground/50 text-sm">No tasks yet</Text>
        </Surface>
      )}

      {/* Todos List */}
      {todos && todos.length > 0 && (
        <View className="gap-2">
          {todos.map((todo) => (
            <Surface key={todo._id} variant="secondary" className="p-3 rounded-lg">
              <View className="flex-row items-center gap-3">
                <Checkbox
                  isSelected={todo.isCompleted}
                  onSelectedChange={(isSelected) => handleToggleTodo(todo._id)}
                />
                <View className="flex-1">
                  <Text
                    className={`text-sm ${todo.isCompleted ? "text-foreground/50 line-through" : "text-foreground"}`}
                  >
                    {todo.text}
                  </Text>
                </View>
                <Button
                  isIconOnly
                  variant="ghost"
                  onPress={() => handleDeleteTodo(todo._id)}
                  size="sm"
                >
                  <Ionicons name="trash-outline" size={16} />
                </Button>
              </View>
            </Surface>
          ))}
        </View>
      )}
    </View>
  );
}
