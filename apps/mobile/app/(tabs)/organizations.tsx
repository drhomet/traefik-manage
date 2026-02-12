import { View, Text } from 'react-native';
import { Surface } from 'heroui-native';

export default function OrganizationsScreen() {
  return (
    <View className="flex-1 bg-background p-4">
      <Surface variant="secondary" className="p-4 rounded-lg">
        <Text className="text-foreground text-xl font-bold mb-2">
          Organizations
        </Text>
        <Text className="text-foreground/70">
          Organization management coming soon...
        </Text>
      </Surface>
    </View>
  );
}
