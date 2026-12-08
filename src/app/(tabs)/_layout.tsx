import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { StyleSheet } from 'react-native';

import { borderWidths, colors, typography } from '@/design-system';
import { useConversations } from '@/lib/social';

export default function TabsLayout() {
  const { data: conversations = [] } = useConversations();
  const unreadConversations = conversations.filter(
    (conversation) => conversation.unreadCount > 0,
  ).length;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.link,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: styles.bar,
        tabBarLabelStyle: typography.caption,
        tabBarBadgeStyle: styles.badge,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Início',
          tabBarIcon: ({ focused, size, color }) => (
            <Ionicons
              name={focused ? 'home' : 'home-outline'}
              color={typeof color === 'string' ? color : colors.textSecondary}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="conversations"
        options={{
          title: 'Conversas',
          tabBarBadge: unreadConversations || undefined,
          tabBarAccessibilityLabel: unreadConversations
            ? `Conversas, ${unreadConversations} não lidas`
            : undefined,
          tabBarIcon: ({ focused, size, color }) => (
            <Ionicons
              name={focused ? 'chatbubble' : 'chatbubble-outline'}
              color={typeof color === 'string' ? color : colors.textSecondary}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ focused, size, color }) => (
            <Ionicons
              name={focused ? 'person' : 'person-outline'}
              color={typeof color === 'string' ? color : colors.textSecondary}
              size={size}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.background,
    borderTopColor: colors.divider,
    borderTopWidth: borderWidths.default,
  },
  badge: { ...typography.badge, backgroundColor: colors.link, color: colors.textOnPrimary },
});
