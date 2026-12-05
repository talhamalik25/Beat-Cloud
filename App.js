import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LaunchScreen } from './src/screens/LaunchScreen';
import { ThemeProvider, colors } from './src/theme';

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <StatusBar style="light" backgroundColor={colors.background} />
        <LaunchScreen />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
