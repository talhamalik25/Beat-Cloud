import { StatusBar } from 'expo-status-bar';
import { Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { PlayerProvider } from './src/context/PlayerContext';
import { RootNavigator } from './src/navigation';
import { ThemeProvider, colors } from './src/theme';

export default function App() {
  const content = (
    <SafeAreaProvider>
      <ThemeProvider>
        <PlayerProvider>
          <AuthProvider>
            <StatusBar style="light" backgroundColor={colors.background} />
            <RootNavigator />
          </AuthProvider>
        </PlayerProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );

  if (Platform.OS === 'web') {
    return (
      <View style={styles.webBackdrop}>
        <View style={styles.webShell}>{content}</View>
      </View>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  webBackdrop: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
  },
  webShell: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    backgroundColor: colors.background,
  },
});
