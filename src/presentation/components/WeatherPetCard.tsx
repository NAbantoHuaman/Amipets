import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getPetWeatherAdvice, PERU_CITIES } from '../../application/services/weatherAdviceService';
import { WeatherAdviceLevel, WeatherData } from '../../domain/models/weather';
import {
  fetchCityWeather,
  getCachedWeather,
  loadSavedCityId,
  saveSelectedCityId,
} from '../../infrastructure/services/weatherApiService';
import { colors, fonts, radius, shadows, spacing } from '../theme';
import { animateListLayout } from '../utils/layoutAnimation';
import { PressableScale } from './PressableScale';
import { WeatherSkeleton } from './Skeleton';

const LEVEL_STYLES: Record<WeatherAdviceLevel, { color: string; background: string; border: string }> = {
  OPTIMO: { color: colors.done, background: colors.doneSoft, border: colors.primaryBorder },
  PRECAUCION: { color: colors.pending, background: colors.pendingSoft, border: '#EED69B' },
  ALERTA: { color: colors.danger, background: colors.dangerSoft, border: colors.dangerBorder },
};

function getUvLabel(uv: number): string {
  if (uv >= 8) return 'Muy alto';
  if (uv >= 6) return 'Alto';
  if (uv >= 3) return 'Moderado';
  return 'Bajo';
}

function getHumidityLabel(humidity: number): string {
  if (humidity >= 80) return 'Alta';
  if (humidity >= 55) return 'Moderada';
  return 'Baja';
}

function getWindLabel(windKmh: number): string {
  if (windKmh >= 25) return 'Fuerte';
  if (windKmh >= 12) return 'Brisa';
  return 'Suave';
}

export function WeatherPetCard() {
  const [cityId, setCityId] = useState<string>('lima');
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const activeCityRef = useRef<string>('lima');

  const loadWeather = useCallback(async (targetCityId: string, isManualRefresh = false) => {
    const city = PERU_CITIES.find((c) => c.id === targetCityId) ?? PERU_CITIES[0];
    activeCityRef.current = city.id;

    if (isManualRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const fresh = await fetchCityWeather(city);
      if (activeCityRef.current === city.id) {
        setWeather(fresh);
      }
    } catch (err) {
      const cached = await getCachedWeather(city.id);
      if (activeCityRef.current !== city.id) return;

      if (cached) {
        setWeather(cached);
      } else {
        setWeather(null);
        setError(err instanceof Error ? err.message : 'No se pudo obtener el clima actual.');
      }
    } finally {
      if (activeCityRef.current === city.id) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    loadSavedCityId().then((savedId) => {
      if (!mounted) return;
      const validId = PERU_CITIES.some((c) => c.id === savedId) ? savedId : 'lima';
      setCityId(validId);
      void loadWeather(validId);
    });
    return () => {
      mounted = false;
    };
  }, [loadWeather]);

  const handleSelectCity = (nextCityId: string) => {
    if (nextCityId === cityId && weather && !error) return;
    animateListLayout();
    setCityId(nextCityId);
    void saveSelectedCityId(nextCityId);
    void loadWeather(nextCityId);
  };

  const advice = useMemo(() => (weather ? getPetWeatherAdvice(weather) : null), [weather]);
  const levelStyle = advice ? LEVEL_STYLES[advice.level] : LEVEL_STYLES.OPTIMO;

  return (
    <>
      <PressableScale
        onPress={() => setModalVisible(true)}
        style={styles.heroWeatherPill}
        accessibilityRole="button"
        accessibilityLabel={
          weather && advice
            ? `Clima en ${weather.cityName}: ${weather.temperatureC} grados, ${advice.badgeLabel}. Toca para ver detalles`
            : 'Consultar clima para paseos'
        }
        testID="weather-hero-pill"
      >
        {loading && !weather ? (
          <>
            <ActivityIndicator size="small" color={colors.primary} style={styles.pillLoader} />
            <Text style={styles.heroPillText}>Clima...</Text>
          </>
        ) : weather && advice ? (
          <>
            <View style={[styles.levelDot, { backgroundColor: levelStyle.color }]} />
            <Ionicons
              name={advice.icon as React.ComponentProps<typeof Ionicons>['name']}
              size={13}
              color={colors.primaryDark}
            />
            <Text style={styles.heroPillText} numberOfLines={1} ellipsizeMode="tail">
              {weather.temperatureC}°C · {weather.cityName}
            </Text>
            <Ionicons name="chevron-down" size={11} color={colors.textSecondary} />
          </>
        ) : (
          <>
            <Ionicons name="cloud-offline-outline" size={13} color={colors.danger} />
            <Text style={styles.heroPillText}>Clima</Text>
            <Ionicons name="chevron-down" size={11} color={colors.textSecondary} />
          </>
        )}
      </PressableScale>

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        statusBarTranslucent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setModalVisible(false)} />

          <View style={styles.modalSheet}>
            <View style={styles.sheetHandle} />

            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <View style={styles.modalIconBox}>
                  <Ionicons name="partly-sunny-outline" size={20} color={colors.primaryDark} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>Clima para mascotas</Text>
                  <Text style={styles.modalSubtitle}>Recomendaciones generales según el clima actual</Text>
                </View>
              </View>

              <View style={styles.modalActions}>
                <PressableScale
                  onPress={() => void loadWeather(cityId, true)}
                  disabled={loading || refreshing}
                  style={styles.iconCircleBtn}
                  accessibilityRole="button"
                  accessibilityLabel="Actualizar clima"
                  testID="weather-refresh"
                >
                  {refreshing ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <Ionicons name="refresh-outline" size={17} color={colors.primaryDark} />
                  )}
                </PressableScale>
                <PressableScale
                  onPress={() => setModalVisible(false)}
                  style={styles.iconCircleBtn}
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar panel de clima"
                >
                  <Ionicons name="close" size={19} color={colors.textSecondary} />
                </PressableScale>
              </View>
            </View>

            <View style={styles.cityGrid}>
              {PERU_CITIES.map((city) => {
                const active = city.id === cityId;
                return (
                  <PressableScale
                    key={city.id}
                    onPress={() => handleSelectCity(city.id)}
                    style={[styles.cityChip, active && styles.cityChipActive]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    testID={`weather-city-${city.id}`}
                  >
                    <Text style={[styles.cityChipText, active && styles.cityChipTextActive]}>
                      {city.name}
                    </Text>
                  </PressableScale>
                );
              })}
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              bounces={false}
              contentContainerStyle={styles.modalScrollContent}
            >
              {loading ? (
                <WeatherSkeleton />
              ) : error && !weather ? (
                <View style={styles.errorBox}>
                  <View style={styles.errorIconWrap}>
                    <Ionicons name="cloud-offline-outline" size={28} color={colors.danger} />
                  </View>
                  <Text style={styles.errorText}>{error}</Text>
                  <PressableScale
                    onPress={() => void loadWeather(cityId)}
                    style={styles.retryBtn}
                    accessibilityRole="button"
                    accessibilityLabel="Reintentar consulta de clima"
                    testID="weather-retry"
                  >
                    <Text style={styles.retryText}>Reintentar</Text>
                  </PressableScale>
                </View>
              ) : weather && advice ? (
                <View style={styles.weatherBody}>
                  <View
                    style={[
                      styles.heroWeatherCard,
                      {
                        backgroundColor: levelStyle.background,
                        borderColor: levelStyle.border,
                      },
                    ]}
                  >
                    <View style={styles.heroTopStrip}>
                      <View style={styles.locationTag}>
                        <Ionicons name="location-outline" size={13} color={colors.textSecondary} />
                        <Text style={styles.locationText}>{weather.cityName}, Perú</Text>
                      </View>
                      <View style={[styles.levelBadge, { borderColor: levelStyle.border }]}>
                        <View style={[styles.badgeDot, { backgroundColor: levelStyle.color }]} />
                        <Text style={[styles.levelBadgeText, { color: levelStyle.color }]}>
                          {advice.badgeLabel}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.heroMetricsRow}>
                      <View style={styles.conditionIconWrap}>
                        <Ionicons
                          name={advice.icon as React.ComponentProps<typeof Ionicons>['name']}
                          size={28}
                          color={levelStyle.color}
                        />
                      </View>
                      <Text style={styles.tempValue}>{weather.temperatureC}°C</Text>
                      <View style={styles.conditionCol}>
                        <Text style={styles.conditionTitle}>{advice.conditionLabel}</Text>
                        <Text style={styles.conditionFeelsLike}>
                          Sensación térmica {weather.apparentTemperatureC}°C
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.metricsRow}>
                    <View style={styles.metricCard}>
                      <Ionicons name="water-outline" size={16} color={colors.sky} />
                      <Text style={styles.metricValue}>{weather.humidityPercent}%</Text>
                      <Text style={styles.metricLabel}>Humedad</Text>
                      <Text style={styles.metricHint}>
                        {getHumidityLabel(weather.humidityPercent)}
                      </Text>
                    </View>

                    <View style={styles.metricCard}>
                      <Ionicons name="flag-outline" size={16} color={colors.primaryDark} />
                      <Text style={styles.metricValue}>{weather.windSpeedKmh} km/h</Text>
                      <Text style={styles.metricLabel}>Viento</Text>
                      <Text style={styles.metricHint}>
                        {getWindLabel(weather.windSpeedKmh)}
                      </Text>
                    </View>

                    <View style={styles.metricCard}>
                      <Ionicons
                        name="sunny-outline"
                        size={16}
                        color={weather.uvIndexMax >= 8 ? colors.danger : colors.pending}
                      />
                      <Text style={styles.metricValue}>{weather.uvIndexMax}</Text>
                      <Text style={styles.metricLabel}>UV máx.</Text>
                      <Text style={styles.metricHint}>{getUvLabel(weather.uvIndexMax)}</Text>
                    </View>
                  </View>

                  <View style={styles.adviceCard}>
                    <View style={styles.adviceRow}>
                      <View style={[styles.adviceIconTile, { backgroundColor: colors.primarySoft }]}>
                        <Ionicons name="paw-outline" size={17} color={colors.primaryDark} />
                      </View>
                      <View style={styles.adviceTextCol}>
                        <Text style={styles.adviceHeading}>Paseos y salidas</Text>
                        <Text style={styles.adviceBody}>{advice.walkAdvice}</Text>
                      </View>
                    </View>

                    <View style={styles.adviceDivider} />

                    <View style={styles.adviceRow}>
                      <View style={[styles.adviceIconTile, { backgroundColor: colors.accentSoft }]}>
                        <Ionicons name="cut-outline" size={17} color={colors.accent} />
                      </View>
                      <View style={styles.adviceTextCol}>
                        <Text style={styles.adviceHeading}>Baño y grooming</Text>
                        <Text style={styles.adviceBody}>{advice.groomingAdvice}</Text>
                      </View>
                    </View>
                  </View>

                  {weather.fromCache && (
                    <Text style={styles.offlineHint}>Sin conexión · Últimos datos disponibles</Text>
                  )}
                </View>
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  heroWeatherPill: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    minWidth: 0,
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.7)',
  },
  pillLoader: {
    transform: [{ scale: 0.65 }],
    marginHorizontal: -3,
  },
  levelDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  heroPillText: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    color: colors.text,
    flexShrink: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    maxHeight: '88%',
    gap: spacing.md,
    ...shadows.raised,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderStrong,
    alignSelf: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  modalIconBox: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontFamily: fonts.bold,
    fontSize: 17,
    color: colors.text,
  },
  modalSubtitle: {
    fontFamily: fonts.regular,
    fontSize: 11.5,
    color: colors.textMuted,
  },
  modalActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconCircleBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  cityChip: {
    flexBasis: '31%',
    flexGrow: 1,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  cityChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  cityChipText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  cityChipTextActive: {
    fontFamily: fonts.bold,
    color: colors.white,
  },
  modalScrollContent: {
    paddingBottom: spacing.xs,
  },
  errorBox: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.lg,
  },
  errorIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  errorText: {
    fontFamily: fonts.regular,
    fontSize: 12.5,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 6,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  retryText: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    color: colors.primaryDark,
  },
  weatherBody: {
    gap: spacing.sm + 2,
  },
  heroWeatherCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
  },
  heroTopStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  locationTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locationText: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: colors.textSecondary,
  },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexShrink: 0,
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  levelBadgeText: {
    fontFamily: fonts.bold,
    fontSize: 11,
  },
  heroMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  conditionIconWrap: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    ...shadows.soft,
  },
  tempValue: {
    fontFamily: fonts.bold,
    fontSize: 34,
    lineHeight: 38,
    color: colors.text,
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
  },
  conditionCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  conditionTitle: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.text,
  },
  conditionFeelsLike: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 16,
    color: colors.textSecondary,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  metricCard: {
    flex: 1,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 2,
  },
  metricValue: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.text,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  metricLabel: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textMuted,
  },
  metricHint: {
    fontFamily: fonts.semibold,
    fontSize: 10.5,
    color: colors.primaryDark,
  },
  adviceCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  adviceRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  adviceIconTile: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    flexShrink: 0,
  },
  adviceTextCol: {
    flex: 1,
    gap: 2,
  },
  adviceHeading: {
    fontFamily: fonts.bold,
    fontSize: 13.5,
    color: colors.text,
  },
  adviceBody: {
    fontFamily: fonts.regular,
    fontSize: 12.5,
    lineHeight: 19,
    color: colors.textSecondary,
  },
  adviceDivider: {
    height: 1,
    backgroundColor: colors.divider,
  },
  offlineHint: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
