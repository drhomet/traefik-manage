import { ScrollView, View, Text } from 'react-native';
import { Link } from 'expo-router';

import { SignIn } from '@/components/SignIn';

export default function SignInScreen() {
  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="flex-1">
      <View className="flex-1 justify-center p-4 gap-4">
        <SignIn />

        <View className="items-center mt-4">
          <Text className="text-foreground/70">
            Don't have an account?{' '}
            <Link href="/sign-up" className="text-primary font-semibold">
              Sign Up
            </Link>
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}
