import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AppProvider } from '../src/hooks/useApp';
import { AuthGate } from '../src/components/AuthGate';
import { colors } from '../src/utils/styles';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthGate>
        <AppProvider>
          <StatusBar style="dark" />
          <Stack
          screenOptions={{
            headerStyle: {
              backgroundColor: colors.background,
            },
            headerShadowVisible: false,
            headerTintColor: colors.text,
            headerTitleStyle: {
              fontWeight: '600',
            },
            contentStyle: {
              backgroundColor: colors.background,
            },
          }}
        >
          <Stack.Screen 
            name="index" 
            options={{ 
              title: 'My Decks',
              headerLargeTitle: true,
            }} 
          />
          <Stack.Screen 
            name="deck/[id]" 
            options={{ 
              title: 'Deck',
            }} 
          />
          <Stack.Screen 
            name="deck/new" 
            options={{ 
              title: 'New Deck',
              presentation: 'modal',
            }} 
          />
          <Stack.Screen 
            name="deck/[id]/edit" 
            options={{ 
              title: 'Edit Deck',
              presentation: 'modal',
            }} 
          />
          <Stack.Screen 
            name="card/new" 
            options={{ 
              title: 'New Card',
              presentation: 'modal',
            }} 
          />
          <Stack.Screen 
            name="card/[id]/edit" 
            options={{ 
              title: 'Edit Card',
              presentation: 'modal',
            }} 
          />
          <Stack.Screen 
            name="study/[deckId]" 
            options={{ 
              title: 'Study',
              headerShown: false,
              presentation: 'fullScreenModal',
            }} 
          />
          <Stack.Screen 
            name="import/[deckId]" 
            options={{ 
              title: 'Import Cards',
              presentation: 'modal',
            }} 
          />
          <Stack.Screen 
            name="history" 
            options={{ 
              title: 'Study History',
              headerShown: false,
            }} 
          />
        </Stack>
      </AppProvider>
      </AuthGate>
    </GestureHandlerRootView>
  );
}
