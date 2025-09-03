import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BorderRadius, Shadows, Spacing, ThemeColors, Typography } from '../../src/constants/Theme';
import { useAuth } from '../../src/contexts/AuthContext';

export default function HomeScreen() {
  const { user } = useAuth();

  const quickActions = [
    {
      icon: 'add-circle-outline',
      title: 'Lend Item',
      description: 'Start a new lending transaction',
      color: ThemeColors.primary.main,
    },
    {
      icon: 'people-outline',
      title: 'Friends',
      description: 'Manage your friend connections',
      color: ThemeColors.accent.olive,
    },
    {
      icon: 'list-outline',
      title: 'My Transactions',
      description: 'View all active lendings',
      color: ThemeColors.accent.magenta,
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={[ThemeColors.primary.glassMedium, ThemeColors.neutral.lightGray]}
        style={styles.background}
      >
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Header Section */}
          <View style={styles.headerSection}>
            <View style={styles.glassCard}>
              <Text style={styles.welcomeText}>
                Welcome back, {user?.user_metadata?.first_name || 'Friend'}!
              </Text>
              <Text style={styles.subtitleText}>
                Keep track of your lending activities
              </Text>
            </View>
          </View>

          {/* Quick Stats Section */}
          <View style={styles.statsSection}>
            <Text style={styles.sectionTitle}>Quick Overview</Text>
            <View style={styles.statsRow}>
              <View style={[styles.statCard, { backgroundColor: ThemeColors.primary.glassMedium, borderColor: ThemeColors.primary.main + '40' }]}>
                <Text style={styles.statNumber}>3</Text>
                <Text style={styles.statLabel}>Items Lent</Text>
              </View>
              <View style={[styles.statCard, { backgroundColor: ThemeColors.accent.magenta + '20', borderColor: ThemeColors.accent.magenta + '40' }]}>
                <Text style={styles.statNumber}>1</Text>
                <Text style={styles.statLabel}>Items Borrowed</Text>
              </View>
              <View style={[styles.statCard, { backgroundColor: ThemeColors.accent.olive + '60', borderColor: ThemeColors.accent.olive + '90' }]}>
                <Text style={styles.statNumber}>5</Text>
                <Text style={styles.statLabel}>Friends</Text>
              </View>
            </View>
          </View>

          {/* Quick Actions Section */}
          <View style={styles.actionsSection}>
            <Text style={styles.sectionTitle}>Quick Actions</Text>
            {quickActions.map((action, index) => (
              <TouchableOpacity key={index} style={styles.actionCard}>
                <LinearGradient
                  colors={[ThemeColors.primary.glass, 'transparent']}
                  style={styles.actionGradient}
                >
                  <View style={styles.actionContent}>
                    <View style={[styles.actionIcon, { backgroundColor: action.color + '20' }]}>
                      <Ionicons name={action.icon as any} size={24} color={action.color} />
                    </View>
                    <View style={styles.actionText}>
                      <Text style={styles.actionTitle}>{action.title}</Text>
                      <Text style={styles.actionDescription}>{action.description}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={ThemeColors.accent.charcoal} />
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            ))}
          </View>

          {/* Recent Activity Section */}
          <View style={styles.activitySection}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            <View style={styles.activityCard}>
              <View style={styles.activityItem}>
                <View style={[styles.activityIcon, { backgroundColor: ThemeColors.primary.glassMedium }]}>
                  <Ionicons name="swap-horizontal" size={16} color={ThemeColors.primary.dark} />
                </View>
                <View style={styles.activityText}>
                  <Text style={styles.activityTitle}>Lent "Power Drill" to Sarah</Text>
                  <Text style={styles.activityTime}>2 hours ago</Text>
                </View>
              </View>
              <View style={styles.activityItem}>
                <View style={[styles.activityIcon, { backgroundColor: ThemeColors.accent.olive + '20' }]}>
                  <Ionicons name="checkmark-circle" size={16} color={ThemeColors.accent.olive} />
                </View>
                <View style={styles.activityText}>
                  <Text style={styles.activityTitle}>Returned "Camping Tent" to Mike</Text>
                  <Text style={styles.activityTime}>Yesterday</Text>
                </View>
              </View>
            </View>
          </View>
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ThemeColors.neutral.lightGray,
  },
  background: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: Spacing.md,
  },
  headerSection: {
    marginTop: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  glassCard: {
    backgroundColor: ThemeColors.primary.glassStrong,
    padding: Spacing.lg,
    borderRadius: BorderRadius.large,
    ...Shadows.glass,
    borderWidth: 0.5,
    borderColor: ThemeColors.accent.olive + '60',
  },
  welcomeText: {
    fontSize: Typography.fontSize.xxl,
    fontWeight: Typography.fontWeight.bold,
    color: ThemeColors.neutral.darkGray,
    marginBottom: Spacing.xs,
  },
  subtitleText: {
    fontSize: Typography.fontSize.md,
    color: ThemeColors.accent.charcoal,
    fontWeight: Typography.fontWeight.medium,
  },
  statsSection: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: Typography.fontSize.lg,
    fontWeight: Typography.fontWeight.semibold,
    color: ThemeColors.neutral.darkGray,
    marginBottom: Spacing.md,
    marginLeft: Spacing.xs,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  statCard: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.medium,
    alignItems: 'center',
    ...Shadows.soft,
    borderWidth: 0.5,
    borderColor: ThemeColors.primary.light + '30',
  },
  statNumber: {
    fontSize: Typography.fontSize.xxl,
    fontWeight: Typography.fontWeight.bold,
    color: ThemeColors.neutral.darkGray,
    marginBottom: Spacing.xs,
  },
  statLabel: {
    fontSize: Typography.fontSize.sm,
    color: ThemeColors.accent.charcoal,
    textAlign: 'center',
  },
  actionsSection: {
    marginBottom: Spacing.lg,
  },
  actionCard: {
    marginBottom: Spacing.sm,
    borderRadius: BorderRadius.medium,
    overflow: 'hidden',
    ...Shadows.soft,
  },
  actionGradient: {
    borderWidth: 0.5,
    borderColor: ThemeColors.primary.light + '30',
    borderRadius: BorderRadius.medium,
  },
  actionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    backgroundColor: ThemeColors.neutral.white + 'F0',
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.medium,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  actionText: {
    flex: 1,
  },
  actionTitle: {
    fontSize: Typography.fontSize.md,
    fontWeight: Typography.fontWeight.semibold,
    color: ThemeColors.neutral.darkGray,
    marginBottom: Spacing.xs,
  },
  actionDescription: {
    fontSize: Typography.fontSize.sm,
    color: ThemeColors.accent.charcoal,
  },
  activitySection: {
    marginBottom: Spacing.xl,
  },
  activityCard: {
    backgroundColor: ThemeColors.neutral.white + 'F0',
    borderRadius: BorderRadius.medium,
    padding: Spacing.md,
    ...Shadows.soft,
    borderWidth: 1,
    borderColor: ThemeColors.primary.light + '30',
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  activityIcon: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.small,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  activityText: {
    flex: 1,
  },
  activityTitle: {
    fontSize: Typography.fontSize.sm,
    fontWeight: Typography.fontWeight.medium,
    color: ThemeColors.neutral.darkGray,
    marginBottom: 2,
  },
  activityTime: {
    fontSize: Typography.fontSize.xs,
    color: ThemeColors.accent.charcoal,
  },
});