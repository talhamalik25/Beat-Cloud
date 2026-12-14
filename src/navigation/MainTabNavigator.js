import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  HomeScreen,
  LibraryScreen,
  ProfileScreen,
  SearchScreen,
} from '../screens';
import { BottomTabBar } from './BottomTabBar';

const Tab = createBottomTabNavigator();

/**
 * Primary 4-tab bottom navigator (Home, Search, Library, Profile).
 */
export function MainTabNavigator() {
  return (
    <Tab.Navigator
      initialRouteName="Home"
      tabBar={(props) => <BottomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Search" component={SearchScreen} />
      <Tab.Screen name="Library" component={LibraryScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
