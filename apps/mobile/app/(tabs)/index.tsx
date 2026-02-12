import { ScrollView, View, Text } from 'react-native';
import { Button, Surface, Spinner } from 'heroui-native';
import { useConvexAuth } from 'convex/react';
import { useRouter } from 'expo-router';

import { authClient } from '@/lib/auth-client';
import { APP_NAME } from '@/constants/App';
import { TodoList } from '@/components/TodoList';

export default function HomeScreen() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { data: session } = authClient.useSession();
  const router = useRouter();

  const handleSignOut = async () => {
    await authClient.signOut();
  };

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center">
        <Spinner size="lg" />
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName={isAuthenticated ? undefined : "flex-1"}
    >
      <View className={`p-4 gap-4 ${!isAuthenticated ? 'flex-1 justify-center' : ''}`}>
        {isAuthenticated && session?.user ? (
          <>
            <Surface variant="secondary" className="p-4 rounded-lg">
              <Text className="text-foreground text-lg font-bold mb-2">
                Welcome, {session.user.name}!
              </Text>
              <Text className="text-foreground/70 mb-4">
                {session.user.email}
              </Text>
              <Button onPress={handleSignOut}>
                <Text>Sign Out</Text>
              </Button>
            </Surface>

            <TodoList />
          </>
        ) : (
          <Surface variant="secondary" className="p-4 rounded-lg gap-4">
            <Text className="text-foreground text-lg font-bold text-center mb-2">
              Welcome to {APP_NAME}
            </Text>
            <Text className="text-foreground/70 text-center mb-4">
              Sign in to get started
            </Text>
            <Button onPress={() => router.push('/sign-in')}>
              <Text>Sign In</Text>
            </Button>
            <Button onPress={() => router.push('/sign-up')}>
              <Text>Sign Up</Text>
            </Button>
          </Surface>
        )}
      </View>
    </ScrollView>
  );
}
