import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PlayerProvider } from './src/context/PlayerContext';
import { RootNavigator } from './src/navigation';
import { ThemeProvider, colors } from './src/theme';

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <PlayerProvider>
          <StatusBar style="light" backgroundColor={colors.background} />
          <RootNavigator />
        </PlayerProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
