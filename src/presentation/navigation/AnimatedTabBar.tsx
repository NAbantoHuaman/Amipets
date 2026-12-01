import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, radius } from '../theme';
import { IconName } from '../utils/requestMeta';
import { TabParamList } from './types';

const TAB_META: Record<
  keyof TabParamList,
  { active: IconName; inactive: IconName; label: string }
> = {
  Home: { active: 'home', inactive: 'home-outline', label: 'Inicio' },
  Requests: { active: 'medkit', inactive: 'medkit-outline', label: 'Clínica' },
  Orders: { active: 'bag-handle', inactive: 'bag-handle-outline', label: 'Pedidos' },
  Catalog: { active: 'storefront', inactive: 'storefront-outline', label: 'Catálogo' },
  Settings: { active: 'settings', inactive: 'settings-outline', label: 'Ajustes' },
};

interface TabItemProps {
  routeKey: string;
  routeName: keyof TabParamList;
  isFocused: boolean;
  label: string;
  badge?: string | number;
  badgeColor?: string;
  accessibilityLabel?: string;
  testID?: string;
  onPress: () => void;
  onLongPress: () => void;
}

function AnimatedTabItem({
  routeName,
  isFocused,
  label,
  badge,
  badgeColor,
  accessibilityLabel,
  testID,
  onPress,
  onLongPress,
}: TabItemProps) {
  const meta = TAB_META[routeName];
  const focusScale = useRef(new Animated.Value(isFocused ? 1.04 : 1)).current;
  const focusLift = useRef(new Animated.Value(isFocused ? -1 : 0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;
  const prevFocusedRef = useRef(isFocused);

  useEffect(() => {
    if (prevFocusedRef.current === isFocused) return;
    prevFocusedRef.current = isFocused;

    if (isFocused) {
      Animated.parallel([
        Animated.sequence([
          Animated.timing(focusScale, {
            toValue: 1.12,
            duration: 95,
            useNativeDriver: true,
          }),
          Animated.spring(focusScale, {
            toValue: 1.04,
            useNativeDriver: true,
            tension: 140,
            friction: 9,
          }),
        ]),
        Animated.spring(focusLift, {
          toValue: -1,
          useNativeDriver: true,
          tension: 140,
          friction: 11,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.spring(focusScale, {
          toValue: 1,
          useNativeDriver: true,
          tension: 140,
          friction: 12,
        }),
        Animated.spring(focusLift, {
          toValue: 0,
          useNativeDriver: true,
          tension: 140,
          friction: 12,
        }),
      ]).start();
    }
  }, [isFocused, focusScale, focusLift]);

  const handlePressIn = () => {
    Animated.spring(pressScale, {
      toValue: 0.92,
      useNativeDriver: true,
      tension: 180,
      friction: 12,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressScale, {
      toValue: 1,
      useNativeDriver: true,
      tension: 180,
      friction: 12,
    }).start();
  };

  const combinedScale = Animated.multiply(focusScale, pressScale);
  const tint = isFocused ? colors.primary : colors.tabBarInactive;

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      accessibilityRole="tab"
      accessibilityState={isFocused ? { selected: true } : {}}
      accessibilityLabel={accessibilityLabel ?? label}
      testID={testID}
      style={styles.tabItem}
    >
      <View style={styles.iconSlot}>
        <Animated.View
          style={{
            transform: [{ translateY: focusLift }, { scale: combinedScale }],
          }}
        >
          <Ionicons
            name={isFocused ? meta.active : meta.inactive}
            size={21}
            color={tint}
          />
          {badge !== undefined && badge !== null && (
            <View
              style={[
                styles.badge,
                badgeColor ? { backgroundColor: badgeColor } : undefined,
              ]}
            >
              <Text style={styles.badgeText} numberOfLines={1}>
                {badge}
              </Text>
            </View>
          )}
        </Animated.View>
      </View>
      <Text
        style={[
          styles.label,
          isFocused ? styles.labelActive : styles.labelInactive,
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function AnimatedTabBar({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [rowWidth, setRowWidth] = useState(0);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  const slideX = useRef(new Animated.Value(0)).current;
  const hasPositionedRef = useRef(false);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const showSub = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const routeCount = state.routes.length || 1;
  const tabWidth = rowWidth > 0 ? rowWidth / routeCount : 0;
  const pillWidth = tabWidth > 0 ? Math.min(Math.max(tabWidth - 16, 44), 64) : 0;

  useEffect(() => {
    if (tabWidth <= 0 || pillWidth <= 0) return;
    const targetX = state.index * tabWidth + (tabWidth - pillWidth) / 2;

    if (!hasPositionedRef.current) {
      slideX.setValue(targetX);
      hasPositionedRef.current = true;
      return;
    }

    Animated.spring(slideX, {
      toValue: targetX,
      useNativeDriver: true,
      tension: 110,
      friction: 12,
    }).start();
  }, [state.index, tabWidth, pillWidth, slideX]);

  if (keyboardVisible) {
    return null;
  }

  const bottomInset = Math.max(insets.bottom, Platform.OS === 'android' ? 10 : 12);
  const barHeight = 64 + bottomInset;

  return (
    <View
      style={[
        styles.bar,
        {
          height: barHeight,
          paddingBottom: bottomInset,
        },
      ]}
    >
      <View
        style={styles.row}
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          if (w > 0 && Math.abs(w - rowWidth) > 1) {
            setRowWidth(w);
          }
        }}
      >
        {pillWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.activeCapsule,
              {
                width: pillWidth,
                transform: [{ translateX: slideX }],
              },
            ]}
          />
        )}

        {state.routes.map((route, index) => {
          const routeName = route.name as keyof TabParamList;
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;

          const label =
            typeof options.tabBarLabel === 'string'
              ? options.tabBarLabel
              : typeof options.title === 'string'
              ? options.title
              : TAB_META[routeName].label;

          const flattenedBadgeStyle = StyleSheet.flatten(options.tabBarBadgeStyle);
          const badgeColor =
            typeof flattenedBadgeStyle?.backgroundColor === 'string'
              ? flattenedBadgeStyle.backgroundColor
              : undefined;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <AnimatedTabItem
              key={route.key}
              routeKey={route.key}
              routeName={routeName}
              isFocused={isFocused}
              label={label}
              badge={options.tabBarBadge}
              badgeColor={badgeColor}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              testID={options.tabBarButtonTestID}
              onPress={onPress}
              onLongPress={onLongPress}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 6,
    ...Platform.select({
      android: { elevation: 4 },
      default: {
        shadowColor: colors.shadow,
        shadowOpacity: 0.05,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: -2 },
      },
    }),
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    position: 'relative',
  },
  activeCapsule: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  iconSlot: {
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 11.5,
    lineHeight: 14,
    marginTop: 2,
    letterSpacing: -0.1,
  },
  labelActive: {
    fontFamily: fonts.semibold,
    color: colors.primary,
  },
  labelInactive: {
    fontFamily: fonts.medium,
    color: colors.tabBarInactive,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -12,
    backgroundColor: colors.danger,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: colors.white,
    fontFamily: fonts.bold,
    fontSize: 10,
    lineHeight: 12,
  },
});
