import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from './src/navigation';
import { ThemeProvider, colors } from './src/theme';

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <StatusBar style="light" backgroundColor={colors.background} />
        <RootNavigator />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
