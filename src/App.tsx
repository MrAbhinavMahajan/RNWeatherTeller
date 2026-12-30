import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import React, {Component, ErrorInfo, PropsWithChildren} from 'react';
import {StyleSheet, Text} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import HomeScreen from './screens/HomeScreen';
import SearchScreen from './screens/SearchScreen';
import SplashScreen from './screens/SplashScreen';
import {APP_THEME_COLOR, COLORS} from './theme';
import type {Coordinates} from './weatherApi';

export type RootStackParamList = {
  Splash: undefined;
  Home: Coordinates | undefined;
  Search: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

class ErrorBoundary extends Component<PropsWithChildren, {hasError: boolean}> {
  state = {hasError: false};

  static getDerivedStateFromError() {
    return {hasError: true};
  }

  componentDidCatch(error: Error, {componentStack}: ErrorInfo) {
    console.error(error, componentStack);
  }

  render() {
    return this.state.hasError ? (
      <Text style={styles.fallback}>
        Something went wrong, please try again
      </Text>
    ) : (
      this.props.children
    );
  }
}

const App = () => (
  <SafeAreaProvider>
    <SafeAreaView style={styles.safeArea}>
      <ErrorBoundary>
        <NavigationContainer>
          <Stack.Navigator
            initialRouteName="Splash"
            screenOptions={{
              gestureEnabled: false,
              animation: 'fade_from_bottom',
              orientation: 'portrait',
              headerShown: false,
            }}>
            <Stack.Screen name="Splash" component={SplashScreen} />
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="Search" component={SearchScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      </ErrorBoundary>
    </SafeAreaView>
  </SafeAreaProvider>
);

export default App;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: APP_THEME_COLOR,
  },
  fallback: {
    color: COLORS.white,
  },
});
