import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  ArtistProfileScreen,
  FullMusicPlayerScreen,
  GlobalRankingsScreen,
  HomeScreen,
  LibraryScreen,
  PlaylistDetailsScreen,
  ProfileScreen,
  QueueScreen,
  SearchScreen,
  YouTubePlayerScreen,
} from '../screens';
import { BottomTabBar } from './BottomTabBar';

const Tab = createBottomTabNavigator();

/**
 * Primary 4-tab bottom navigator (Home, Search, Library, Profile)
 * with contextual detail, player, queue, artist, and rankings routes.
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
      <Tab.Screen name="FullPlayer" component={FullMusicPlayerScreen} />
      <Tab.Screen name="Queue" component={QueueScreen} />
      <Tab.Screen name="ArtistProfile" component={ArtistProfileScreen} />
      <Tab.Screen name="GlobalRankings" component={GlobalRankingsScreen} />
      <Tab.Screen name="YouTubePlayer" component={YouTubePlayerScreen} />
    </Tab.Navigator>
  );
}
