import { AppProviders } from './app/providers';
import { AppRoutes } from './app/router';
import { AppSplash } from './components/ui/AppSplash';

export function App() {
  return (
    <AppProviders>
      <AppSplash />
      <AppRoutes />
    </AppProviders>
  );
}

export default App;
