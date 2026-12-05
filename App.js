import { StatusBar } from 'expo-status-bar';
import { LaunchScreen } from './src/screens/LaunchScreen';
import { ThemeProvider, colors } from './src/theme';

export default function App() {
  return (
    <ThemeProvider>
      <StatusBar style="light" backgroundColor={colors.primaryBackground} />
      <LaunchScreen />
    </ThemeProvider>
  );
}
