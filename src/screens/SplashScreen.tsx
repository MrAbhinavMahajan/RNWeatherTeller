import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useEffect} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {moderateScale} from 'react-native-size-matters';
import type {RootStackParamList} from '../App';
import {APP_THEME_COLOR, COLORS} from '../theme';

const SPLASH_DURATION_MS = 3000;

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

const SplashScreen = ({navigation}: Props) => {
  useEffect(() => {
    const timer = setTimeout(
      () => navigation.replace('Home'),
      SPLASH_DURATION_MS,
    );
    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <View style={styles.container}>
      <Text style={styles.appName}>Weather Teller!</Text>
    </View>
  );
};

export default SplashScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: APP_THEME_COLOR,
    justifyContent: 'center',
    alignItems: 'center',
  },
  appName: {
    fontSize: moderateScale(30),
    fontWeight: '900',
    color: COLORS.white,
  },
});
