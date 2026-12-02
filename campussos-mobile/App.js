import React from 'react';
<<<<<<< HEAD
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AuthProvider, useAuth } from './src/AuthContext';
import { colors } from './src/theme';
import LoginScreen from './src/screens/LoginScreen';
=======
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { DeviceProvider } from './src/DeviceContext';
import { colors } from './src/theme';
>>>>>>> de5fbad46b26948e645a1e42cdef845697720ae9
import HomeScreen from './src/screens/HomeScreen';
import SosFormScreen from './src/screens/SosFormScreen';
import TipsScreen from './src/screens/TipsScreen';
import LogScreen from './src/screens/LogScreen';
<<<<<<< HEAD

const Stack = createNativeStackNavigator();

function Routes() {
  const { user, loading } = useAuth();
  if (loading) return <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator size="large" color={colors.teal} /></View>;
  return (
    <Stack.Navigator screenOptions={{ headerTintColor: colors.ink }}>
      {!user ? (
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
      ) : (
        <>
          <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'CampusSOS' }} />
          <Stack.Screen name="SosForm" component={SosFormScreen} options={{ title: 'Emergency details' }} />
          <Stack.Screen name="Tips" component={TipsScreen} options={{ title: 'While help is coming', headerBackVisible: false }} />
          <Stack.Screen name="Log" component={LogScreen} options={{ title: 'My incident log' }} />
        </>
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <NavigationContainer>
        <Routes />
      </NavigationContainer>
    </AuthProvider>
=======
import FirstAidChatScreen from './src/screens/FirstAidChatScreen';

const Stack = createNativeStackNavigator();

const headerOptions = {
  headerStyle: { backgroundColor: colors.green },
  headerTintColor: '#fff',
  headerTitleStyle: { fontWeight: '700' },
  headerShadowVisible: false,
  contentStyle: { backgroundColor: colors.paper },
};

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <DeviceProvider>
        <NavigationContainer>
          {/* No login: the app opens straight on the SOS screen */}
          <Stack.Navigator screenOptions={headerOptions}>
            <Stack.Screen name="Home" component={HomeScreen} options={{ headerShown: false, title: 'CampusSOS' }} />
            <Stack.Screen name="SosForm" component={SosFormScreen} options={{ title: 'Emergency details' }} />
            <Stack.Screen name="Tips" component={TipsScreen} options={{ title: 'Help is on the way', headerBackVisible: false }} />
            <Stack.Screen name="FirstAidChat" component={FirstAidChatScreen} options={{ title: 'First-aid assistant' }} />
            <Stack.Screen name="Log" component={LogScreen} options={{ title: 'My incident log' }} />
          </Stack.Navigator>
        </NavigationContainer>
      </DeviceProvider>
    </SafeAreaProvider>
>>>>>>> de5fbad46b26948e645a1e42cdef845697720ae9
  );
}
