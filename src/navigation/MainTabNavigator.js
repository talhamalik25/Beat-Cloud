import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  HomeScreen,
  LibraryScreen,
  PlaylistDetailsScreen,
  ProfileScreen,
  SearchScreen,
} from '../screens';
import { BottomTabBar } from './BottomTabBar';

const Tab = createBottomTabNavigator();

/**
 * Primary 4-tab bottom navigator (Home, Search, Library, Profile)
 * with contextual PlaylistDetails route.
 */
export function MainTabNavigator() {
  return (
    <Tab.Navigator
      initialRouteName="Home"
      backBehavior="history"
      tabBar={(props) => <BottomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Search" component={SearchScreen} />
      <Tab.Screen name="Library" component={LibraryScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
      <Tab.Screen name="PlaylistDetails" component={PlaylistDetailsScreen} />
    </Tab.Navigator>
  );
}
