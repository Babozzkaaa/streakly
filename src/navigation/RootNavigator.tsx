import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useColors } from '../shared/theme';
import HomeScreen from '../features/home/HomeScreen';
import NewGoalScreen from '../features/goals/screens/NewGoalScreen';
import GoalDetailScreen from '../features/goals/screens/GoalDetailScreen';
import ArchivedScreen from '../features/goals/screens/ArchivedScreen';

export type RootStackParamList = {
  Home: undefined;
  NewGoal: undefined;
  GoalDetail: { goalId: number; readOnly?: boolean };
  Archived: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  const c = useColors();
  return (
    <Stack.Navigator
      initialRouteName="Home"
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: c.bg },
      }}
    >
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="NewGoal" component={NewGoalScreen} />
      <Stack.Screen name="GoalDetail" component={GoalDetailScreen} />
      <Stack.Screen name="Archived" component={ArchivedScreen} />
    </Stack.Navigator>
  );
}
