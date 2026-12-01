/**
 * Application entry: providers (theme, snackbar) and the navigation shell.
 */
import React from 'react';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {SnackbarProvider, ThemeProvider} from './design-system';
import {AppNavigator} from './navigation/RootNavigator';
import {GlobalConnectivity} from './components/GlobalConnectivity';

function App(): React.JSX.Element {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <SnackbarProvider>
          <GlobalConnectivity />
          <AppNavigator />
        </SnackbarProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

export default App;
