import { View, Text } from 'react-native';
import { Surface } from 'heroui-native';

export default function MembersScreen() {
  return (
    <View className="flex-1 bg-background p-4">
      <Surface variant="secondary" className="p-4 rounded-lg">
        <Text className="text-foreground text-xl font-bold mb-2">
          Members
        </Text>
        <Text className="text-foreground/70">
          Member management coming soon...
        </Text>
      </Surface>
    </View>
  );
}
