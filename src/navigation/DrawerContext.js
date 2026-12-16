import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform } from 'react-native';

const DrawerContext = createContext({
  isOpen: false,
  openDrawer: () => {},
  closeDrawer: () => {},
  activeRouteName: 'Home',
  activeRouteParams: undefined,
  setActiveRoute: () => {},
});

export function useNavigationDrawer() {
  return useContext(DrawerContext);
}

/**
 * App-level drawer state so the Home avatar can open a single overlay
 * without introducing a second navigation stack.
 */
export function NavigationDrawerProvider({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeRoute, setActiveRoute] = useState({
    name: 'Home',
    params: undefined,
  });
  const pushedRef = useRef(false);

  const isWeb = Platform.OS === 'web' && typeof window !== 'undefined';

  const openDrawer = useCallback(() => {
    if (!isWeb) {
      setIsOpen(true);
      return;
    }

    try {
      window.history.pushState({ beatcloudDrawer: true }, '');
      pushedRef.current = true;
    } catch {
      // Ignore history API errors in restricted browser contexts.
    }
    setIsOpen(true);
  }, [isWeb]);

  const closeDrawer = useCallback(() => {
    if (!isWeb) {
      setIsOpen(false);
      return;
    }
    setIsOpen((currentlyOpen) => {
      if (currentlyOpen && pushedRef.current && window.history.state?.beatcloudDrawer) {
        pushedRef.current = false;
        window.history.back();
      }
      return false;
    });
  }, [isWeb]);

  const handleWebPopState = useCallback(() => {
    pushedRef.current = false;
    setIsOpen(false);
  }, []);

  const value = useMemo(
    () => ({
      isOpen,
      openDrawer,
      closeDrawer,
      handleWebPopState,
      activeRouteName: activeRoute.name,
      activeRouteParams: activeRoute.params,
      setActiveRoute,
    }),
    [
      activeRoute.name,
      activeRoute.params,
      closeDrawer,
      handleWebPopState,
      isOpen,
      openDrawer,
    ]
  );

  return (
    <DrawerContext.Provider value={value}>{children}</DrawerContext.Provider>
  );
}
