import { ScrollView, View, Text } from 'react-native';
import { Link } from 'expo-router';

import { SignUp } from '@/components/SignUp';

export default function SignUpScreen() {
  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="flex-1">
      <View className="flex-1 justify-center p-4 gap-4">
        <SignUp />

        <View className="items-center mt-4">
          <Text className="text-foreground/70">
            Already have an account?{' '}
            <Link href="/sign-in" className="text-primary font-semibold">
              Sign In
            </Link>
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}
