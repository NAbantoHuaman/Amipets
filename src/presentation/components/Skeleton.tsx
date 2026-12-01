import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { colors, common, radius, spacing } from '../theme';

interface SkeletonBoxProps {
  width?: number | `${number}%`;
  height: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

export function SkeletonBox({
  width = '100%',
  height,
  borderRadius = radius.sm,
  style,
}: SkeletonBoxProps) {
  const [measuredWidth, setMeasuredWidth] = useState(140);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: 1200,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [progress]);

  const opacity = progress.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.72, 1, 0.72],
  });

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-measuredWidth, measuredWidth],
  });

  return (
    <Animated.View
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        if (w > 0 && Math.abs(w - measuredWidth) > 2) {
          setMeasuredWidth(w);
        }
      }}
      style={[
        styles.box,
        {
          width,
          height,
          borderRadius,
          opacity,
        },
        style,
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.shimmerSweep,
          {
            width: Math.max(measuredWidth * 0.55, 48),
            transform: [{ translateX }, { skewX: '-16deg' }],
          },
        ]}
      />
    </Animated.View>
  );
}

interface CardListSkeletonProps {
  count?: number;
  variant?: 'request' | 'order' | 'catalog';
}

export function CardListSkeleton({
  count = 3,
  variant = 'request',
}: CardListSkeletonProps) {
  const isCatalog = variant === 'catalog';

  return (
    <View style={styles.listWrap} accessibilityLabel="Cargando contenido">
      {Array.from({ length: count }).map((_, index) => (
        <View key={index} style={styles.card}>
          <View style={styles.cardTop}>
            <SkeletonBox
              width={isCatalog ? 64 : 48}
              height={isCatalog ? 64 : 48}
              borderRadius={isCatalog ? radius.md : radius.pill}
            />
            <View style={styles.cardBody}>
              <View style={styles.cardTitleRow}>
                <SkeletonBox width="56%" height={15} borderRadius={6} />
                <SkeletonBox width={68} height={22} borderRadius={radius.pill} />
              </View>
              <SkeletonBox width="78%" height={12} borderRadius={6} />
              <SkeletonBox width="44%" height={11} borderRadius={6} />
            </View>
          </View>

          <View style={styles.cardFooter}>
            <View style={styles.chipRow}>
              <SkeletonBox width={74} height={22} borderRadius={radius.pill} />
              <SkeletonBox width={62} height={22} borderRadius={radius.pill} />
            </View>
            <SkeletonBox width={isCatalog ? 70 : 54} height={24} borderRadius={radius.pill} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function WeatherSkeleton() {
  return (
    <View style={styles.weatherWrap} accessibilityLabel="Cargando información del clima">
      <View style={styles.weatherHeroCard}>
        <View style={styles.weatherTopStrip}>
          <SkeletonBox width={96} height={14} borderRadius={6} />
          <SkeletonBox width={104} height={24} borderRadius={radius.pill} />
        </View>
        <View style={styles.weatherHeroLeft}>
          <SkeletonBox width={54} height={54} borderRadius={16} />
          <SkeletonBox width={78} height={36} borderRadius={radius.sm} />
          <View style={styles.weatherTempCol}>
            <SkeletonBox width="78%" height={14} borderRadius={6} />
            <SkeletonBox width="92%" height={12} borderRadius={6} />
          </View>
        </View>
      </View>

      <View style={styles.weatherMetricsRow}>
        {[0, 1, 2].map((idx) => (
          <View key={idx} style={styles.weatherMetricCard}>
            <SkeletonBox width={18} height={18} borderRadius={9} />
            <SkeletonBox width={46} height={15} borderRadius={6} />
            <SkeletonBox width={44} height={11} borderRadius={6} />
            <SkeletonBox width={40} height={10} borderRadius={6} />
          </View>
        ))}
      </View>

      <View style={styles.weatherAdviceBox}>
        <View style={styles.weatherAdviceRow}>
          <SkeletonBox width={34} height={34} borderRadius={11} />
          <View style={styles.weatherAdviceLines}>
            <SkeletonBox width={68} height={14} borderRadius={6} />
            <SkeletonBox width="96%" height={12} borderRadius={6} />
            <SkeletonBox width="72%" height={12} borderRadius={6} />
          </View>
        </View>
        <View style={styles.weatherAdviceDivider} />
        <View style={styles.weatherAdviceRow}>
          <SkeletonBox width={34} height={34} borderRadius={11} />
          <View style={styles.weatherAdviceLines}>
            <SkeletonBox width={118} height={14} borderRadius={6} />
            <SkeletonBox width="92%" height={12} borderRadius={6} />
            <SkeletonBox width="66%" height={12} borderRadius={6} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
  },
  shimmerSweep: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
  },
  listWrap: {
    gap: spacing.sm,
    width: '100%',
  },
  card: {
    ...common.card,
    padding: spacing.md,
    gap: spacing.sm,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  cardBody: {
    flex: 1,
    gap: 7,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  weatherWrap: {
    gap: spacing.sm + 2,
  },
  weatherHeroCard: {
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  weatherTopStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  weatherHeroLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  weatherTempCol: {
    flex: 1,
    gap: 6,
  },
  weatherMetricsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  weatherMetricCard: {
    flex: 1,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 5,
  },
  weatherAdviceBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  weatherAdviceDivider: {
    height: 1,
    backgroundColor: colors.divider,
  },
  weatherAdviceRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  weatherAdviceLines: {
    flex: 1,
    gap: 6,
  },
});
