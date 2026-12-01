import React, { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  EmptyState,
  FadeInView,
  IconButton,
  PawBackdrop,
  PetAvatar,
  PressableScale,
  PriorityChip,
  PulseView,
  StatusChip,
} from '../components';
import { useRequests } from '../context/RequestsContext';
import { RootStackParamList } from '../navigation/types';
import { colors, common, fonts, radius, shadows, spacing, typography } from '../theme';
import { formatLongToday, formatTime, isSameDay } from '../utils/date';
import { animateListLayout } from '../utils/layoutAnimation';
import { SERVICE_META } from '../utils/requestMeta';
import { sortByAttentionOrder } from '../utils/requests';

type Props = NativeStackScreenProps<RootStackParamList, 'Calendar'>;

const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];
const SHORT_MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const WEEKDAY_HEADERS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

interface CalendarCell {
  key: string;
  dateNumber: number;
  fullDate: Date;
  inCurrentMonth: boolean;
  isToday: boolean;
}

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatShortDayTag(iso: string): string {
  const d = new Date(iso);
  return `${d.getDate()} ${SHORT_MONTHS[d.getMonth()]}`;
}

function formatCountLabel(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

function buildMonthWeeks(year: number, month: number, todayKey: string): CalendarCell[][] {
  const firstOfMonth = new Date(year, month, 1, 12, 0, 0, 0);
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

  const startDate = new Date(year, month, 1 - startOffset, 12, 0, 0, 0);
  const weeks: CalendarCell[][] = [];

  for (let idx = 0; idx < totalCells; idx += 7) {
    const row: CalendarCell[] = [];
    for (let col = 0; col < 7; col++) {
      const cellDate = new Date(startDate);
      cellDate.setDate(startDate.getDate() + idx + col);
      const key = toDateKey(cellDate);
      row.push({
        key,
        dateNumber: cellDate.getDate(),
        fullDate: cellDate,
        inCurrentMonth: cellDate.getMonth() === month && cellDate.getFullYear() === year,
        isToday: key === todayKey,
      });
    }
    weeks.push(row);
  }

  return weeks;
}

export function CalendarScreen({ navigation }: Props) {
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    return d;
  }, []);
  const todayKey = useMemo(() => toDateKey(today), [today]);

  const [viewMonth, setViewMonth] = useState<{ year: number; month: number }>(() => ({
    year: today.getFullYear(),
    month: today.getMonth(),
  }));
  const [selectedDate, setSelectedDate] = useState<Date>(today);
  const [showAllDays, setShowAllDays] = useState(false);

  const { requests } = useRequests();

  const selectedKey = toDateKey(selectedDate);
  const isViewingToday = selectedKey === todayKey;
  const isCurrentMonth =
    viewMonth.year === today.getFullYear() && viewMonth.month === today.getMonth();
  const showTodayPill = !isViewingToday || !isCurrentMonth || showAllDays;

  const weeks = useMemo(
    () => buildMonthWeeks(viewMonth.year, viewMonth.month, todayKey),
    [viewMonth.year, viewMonth.month, todayKey],
  );

  const dayStatsByKey = useMemo(() => {
    const map: Record<string, { count: number; hasUrgent: boolean }> = {};
    for (const r of requests) {
      const key = toDateKey(new Date(r.fechaRegistro));
      if (!map[key]) {
        map[key] = { count: 0, hasUrgent: false };
      }
      map[key].count += 1;
      if (r.tipoServicio === 'EMERGENCIA' || r.prioridad === 'URGENTE') {
        map[key].hasUrgent = true;
      }
    }
    return map;
  }, [requests]);

  const monthCount = useMemo(
    () =>
      requests.filter((r) => {
        const d = new Date(r.fechaRegistro);
        return d.getFullYear() === viewMonth.year && d.getMonth() === viewMonth.month;
      }).length,
    [requests, viewMonth.year, viewMonth.month],
  );

  const scheduledList = useMemo(() => {
    if (showAllDays) {
      return sortByAttentionOrder(requests);
    }
    const forSelectedDay = requests.filter((r) => isSameDay(r.fechaRegistro, selectedDate));
    return sortByAttentionOrder(forSelectedDay);
  }, [requests, selectedDate, showAllDays]);

  const goPrevMonth = () => {
    animateListLayout();
    setViewMonth((prev) =>
      prev.month === 0
        ? { year: prev.year - 1, month: 11 }
        : { year: prev.year, month: prev.month - 1 },
    );
  };

  const goNextMonth = () => {
    animateListLayout();
    setViewMonth((prev) =>
      prev.month === 11
        ? { year: prev.year + 1, month: 0 }
        : { year: prev.year, month: prev.month + 1 },
    );
  };

  const goToday = () => {
    animateListLayout();
    setViewMonth({ year: today.getFullYear(), month: today.getMonth() });
    setSelectedDate(today);
    setShowAllDays(false);
  };

  const handleSelectCell = (cell: CalendarCell) => {
    animateListLayout();
    setShowAllDays(false);
    setSelectedDate(cell.fullDate);
    if (!cell.inCurrentMonth) {
      setViewMonth({
        year: cell.fullDate.getFullYear(),
        month: cell.fullDate.getMonth(),
      });
    }
  };

  const toggleShowAll = () => {
    animateListLayout();
    setShowAllDays((prev) => !prev);
  };

  const monthSubtitle =
    monthCount === 0
      ? 'Sin atenciones este mes'
      : `${formatCountLabel(monthCount, 'atención', 'atenciones')} este mes`;

  return (
    <SafeAreaView style={common.screen} edges={['top']}>
      <PawBackdrop variant="detail" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <FadeInView delay={30} distance={8}>
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              <IconButton
                icon="arrow-back"
                onPress={() => navigation.goBack()}
                accessibilityLabel="Volver"
                size={40}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.subtitle}>Agenda de Atenciones</Text>
                <Text style={typography.title} accessibilityRole="header">
                  Calendario Clínico
                </Text>
              </View>
            </View>

            {showTodayPill && (
              <PressableScale
                onPress={goToday}
                style={styles.todayPill}
                accessibilityRole="button"
                accessibilityLabel="Ir a hoy en el calendario"
                testID="calendar-go-today"
              >
                <Ionicons name="today-outline" size={14} color={colors.primaryDark} />
                <Text style={styles.todayPillText}>Hoy</Text>
              </PressableScale>
            )}
          </View>
        </FadeInView>

        <FadeInView delay={70} distance={10}>
          <View style={styles.calendarCard}>
            <View style={styles.monthHeader}>
              <PressableScale
                onPress={goPrevMonth}
                style={styles.monthNavBtn}
                accessibilityRole="button"
                accessibilityLabel="Mes anterior"
                testID="calendar-prev-month"
              >
                <Ionicons name="chevron-back" size={18} color={colors.primaryDark} />
              </PressableScale>

              <View style={styles.monthTitleCol}>
                <Text style={styles.monthTitle}>
                  {MONTH_NAMES[viewMonth.month]} {viewMonth.year}
                </Text>
                <Text style={styles.monthSubtitle}>{monthSubtitle}</Text>
              </View>

              <PressableScale
                onPress={goNextMonth}
                style={styles.monthNavBtn}
                accessibilityRole="button"
                accessibilityLabel="Mes siguiente"
                testID="calendar-next-month"
              >
                <Ionicons name="chevron-forward" size={18} color={colors.primaryDark} />
              </PressableScale>
            </View>

            <View style={styles.weekdayRow}>
              {WEEKDAY_HEADERS.map((dayName) => (
                <View key={dayName} style={styles.weekdayCell}>
                  <Text style={styles.weekdayText}>{dayName}</Text>
                </View>
              ))}
            </View>

            <View style={styles.weeksGrid}>
              {weeks.map((week, wIdx) => (
                <View key={wIdx} style={styles.weekGridRow}>
                  {week.map((cell) => {
                    const isSelected = !showAllDays && cell.key === selectedKey;
                    const stats = dayStatsByKey[cell.key];
                    const dotCount = stats ? Math.min(stats.count, 3) : 0;

                    return (
                      <PressableScale
                        key={cell.key}
                        onPress={() => handleSelectCell(cell)}
                        style={[
                          styles.gridDayCell,
                          cell.isToday && !isSelected && styles.gridDayCellToday,
                          isSelected && styles.gridDayCellSelected,
                        ]}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                        accessibilityLabel={`${cell.dateNumber} de ${
                          MONTH_NAMES[cell.fullDate.getMonth()]
                        }${stats ? `, ${stats.count} atenciones` : ''}`}
                      >
                        <Text
                          style={[
                            styles.gridDayText,
                            !cell.inCurrentMonth && styles.gridDayTextMuted,
                            cell.isToday && !isSelected && styles.gridDayTextToday,
                            isSelected && styles.gridDayTextSelected,
                          ]}
                        >
                          {cell.dateNumber}
                        </Text>

                        <View style={styles.gridDotsRow}>
                          {dotCount > 0 ? (
                            Array.from({ length: dotCount }).map((_, dotIdx) => (
                              <View
                                key={dotIdx}
                                style={[
                                  styles.gridDot,
                                  {
                                    backgroundColor: isSelected
                                      ? colors.white
                                      : stats?.hasUrgent && dotIdx === 0
                                      ? colors.danger
                                      : colors.primary,
                                  },
                                ]}
                              />
                            ))
                          ) : (
                            <View style={styles.gridDotSpacer} />
                          )}
                        </View>
                      </PressableScale>
                    );
                  })}
                </View>
              ))}
            </View>

            <View style={styles.calendarFooter}>
              <View style={styles.legendRow}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendSwatch, styles.legendSwatchToday]} />
                  <Text style={styles.legendText}>Hoy</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
                  <Text style={styles.legendText}>Con citas</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: colors.danger }]} />
                  <Text style={styles.legendText}>Urgencia</Text>
                </View>
              </View>

              {requests.length > 0 && (
                <Pressable
                  onPress={toggleShowAll}
                  style={[styles.toggleAllPill, showAllDays && styles.toggleAllPillActive]}
                  accessibilityRole="button"
                  accessibilityLabel={
                    showAllDays ? 'Filtrar por el día seleccionado' : 'Ver todas las atenciones'
                  }
                >
                  <Ionicons
                    name={showAllDays ? 'today-outline' : 'list-outline'}
                    size={13}
                    color={showAllDays ? colors.white : colors.primaryDark}
                  />
                  <Text
                    style={[
                      styles.toggleAllText,
                      showAllDays && styles.toggleAllTextActive,
                    ]}
                  >
                    {showAllDays ? 'Solo este día' : `Ver todas (${requests.length})`}
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        </FadeInView>

        <FadeInView delay={110} distance={10}>
          <View style={styles.daySummaryBar}>
            <View style={styles.summaryTopRow}>
              <View style={styles.shiftBadge}>
                {isViewingToday && !showAllDays && (
                  <PulseView minScale={0.7} maxScale={1.3} duration={1300}>
                    <View style={styles.liveDot} />
                  </PulseView>
                )}
                <Text style={styles.shiftBadgeText}>
                  {showAllDays
                    ? 'RESUMEN GENERAL'
                    : isViewingToday
                    ? 'TURNO EN CURSO · HOY'
                    : 'DÍA SELECCIONADO'}
                </Text>
              </View>
              <Text style={styles.shiftTime}>08:00 – 20:00</Text>
            </View>
            <Text style={styles.shiftTitle}>
              {showAllDays
                ? 'Todas las atenciones registradas'
                : `Atención Médica · ${formatLongToday(selectedDate)}`}
            </Text>
          </View>
        </FadeInView>

        <FadeInView delay={150} distance={12}>
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={typography.heading}>Cronograma de Pacientes</Text>
              <Text style={styles.countBadge}>
                {formatCountLabel(scheduledList.length, 'atención', 'atenciones')}
              </Text>
            </View>

            {scheduledList.length === 0 ? (
              <EmptyState
                compact
                illustration="clinic"
                title={
                  requests.length === 0
                    ? 'Sin atenciones registradas'
                    : `Sin turnos para el ${formatShortDayTag(selectedDate.toISOString())}`
                }
                message={
                  requests.length === 0
                    ? 'Cuando ingresen solicitudes de atención médica, aparecerán organizadas en este calendario.'
                    : 'No hay pacientes programados para esta fecha. Toca otro día en el calendario para consultar sus turnos.'
                }
              />
            ) : (
              <View style={{ gap: spacing.sm, marginTop: spacing.xs }}>
                {scheduledList.map((r) => {
                  const service = SERVICE_META[r.tipoServicio];
                  const isEmergency = r.tipoServicio === 'EMERGENCIA' || r.prioridad === 'URGENTE';
                  const timeStr = formatTime(r.fechaRegistro);

                  return (
                    <PressableScale
                      key={r.id}
                      onPress={() => navigation.navigate('RequestDetail', { requestId: r.id })}
                      style={[styles.appointmentCard, isEmergency && styles.emergencyCard]}
                      accessibilityRole="button"
                      accessibilityLabel={`Atención de ${r.mascotaNombre}. Toca para ver detalle`}
                    >
                      <View
                        style={[
                          styles.leftAccentBar,
                          { backgroundColor: isEmergency ? colors.danger : colors.primary },
                        ]}
                      />

                      <View style={styles.timeCol}>
                        {showAllDays && (
                          <Text style={styles.dayTagText}>{formatShortDayTag(r.fechaRegistro)}</Text>
                        )}
                        <Text style={styles.timeText}>{timeStr.split(' ')[0]}</Text>
                        <Text style={styles.timePeriod}>{timeStr.split(' ').slice(1).join(' ')}</Text>
                      </View>

                      <View style={styles.dividerVertical} />

                      <PetAvatar species={r.especie} breed={r.raza} size={42} />

                      <View style={styles.detailsCol}>
                        <View style={styles.topDetailsRow}>
                          <Text style={styles.patientName} numberOfLines={1}>
                            {r.mascotaNombre}
                          </Text>
                          <PriorityChip priority={r.prioridad} size="sm" />
                        </View>

                        <Text style={styles.clientText} numberOfLines={1}>
                          Tutor: {r.clienteNombre} · {r.telefono}
                        </Text>

                        {r.registradoPor && (
                          <View style={styles.staffBadgeRow}>
                            <Ionicons name="person-outline" size={11} color={colors.textMuted} />
                            <Text style={styles.staffBadgeText} numberOfLines={1}>
                              {r.registradoPor}
                            </Text>
                          </View>
                        )}

                        <View style={styles.bottomMetaRow}>
                          <View style={styles.serviceTag}>
                            <Ionicons name={service.icon} size={11} color={service.color} />
                            <Text
                              style={[styles.serviceText, { color: service.color }]}
                              numberOfLines={1}
                            >
                              {service.label}
                            </Text>
                          </View>
                          <StatusChip status={r.estado} size="sm" />
                        </View>
                      </View>
                    </PressableScale>
                  );
                })}
              </View>
            )}
          </View>
        </FadeInView>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xxl,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  subtitle: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  todayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  todayPillText: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    color: colors.primaryDark,
  },

  calendarCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
    ...shadows.soft,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  monthNavBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitleCol: {
    alignItems: 'center',
    flex: 1,
  },
  monthTitle: {
    fontFamily: fonts.bold,
    fontSize: 16.5,
    color: colors.text,
  },
  monthSubtitle: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    color: colors.textMuted,
    marginTop: 1,
  },
  weekdayRow: {
    flexDirection: 'row',
    paddingTop: 2,
  },
  weekdayCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
  },
  weekdayText: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  weeksGrid: {
    gap: 6,
  },
  weekGridRow: {
    flexDirection: 'row',
    gap: 4,
  },
  gridDayCell: {
    flex: 1,
    minHeight: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
    gap: 3,
  },
  gridDayCellToday: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  gridDayCellSelected: {
    backgroundColor: colors.primary,
    ...Platform.select({
      android: { elevation: 3 },
      default: {
        shadowColor: colors.primary,
        shadowOpacity: 0.3,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
      },
    }),
  },
  gridDayText: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  gridDayTextMuted: {
    color: colors.textMuted,
    opacity: 0.38,
    fontFamily: fonts.regular,
  },
  gridDayTextToday: {
    color: colors.primaryDark,
    fontFamily: fonts.bold,
  },
  gridDayTextSelected: {
    color: colors.white,
    fontFamily: fonts.bold,
  },
  gridDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    height: 6,
  },
  gridDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  gridDotSpacer: {
    height: 5,
  },
  calendarFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendSwatch: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  legendSwatchToday: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1.2,
    borderColor: colors.primary,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  legendText: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textMuted,
  },
  toggleAllPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  toggleAllPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  toggleAllText: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    color: colors.primaryDark,
  },
  toggleAllTextActive: {
    color: colors.white,
  },

  daySummaryBar: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    gap: 4,
  },
  summaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  shiftBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.done,
  },
  shiftBadgeText: {
    fontFamily: fonts.bold,
    fontSize: 10,
    color: colors.done,
    letterSpacing: 0.4,
  },
  shiftTime: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: colors.primaryDark,
    fontVariant: ['tabular-nums'],
  },
  shiftTitle: {
    fontFamily: fonts.bold,
    fontSize: 14.5,
    color: colors.text,
  },

  section: {
    gap: spacing.xs,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  countBadge: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  appointmentCard: {
    ...common.card,
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.sm,
    position: 'relative',
    overflow: 'hidden',
  },
  emergencyCard: {
    borderColor: colors.dangerBorder,
  },
  leftAccentBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  timeCol: {
    alignItems: 'center',
    minWidth: 46,
  },
  dayTagText: {
    fontFamily: fonts.semibold,
    fontSize: 10,
    color: colors.primaryDark,
    marginBottom: 1,
  },
  timeText: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  timePeriod: {
    fontFamily: fonts.medium,
    fontSize: 9.5,
    color: colors.textMuted,
  },
  dividerVertical: {
    width: 1,
    height: '75%',
    backgroundColor: colors.divider,
  },
  detailsCol: {
    flex: 1,
    gap: 2,
  },
  topDetailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  patientName: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.text,
    flex: 1,
  },
  clientText: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  staffBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 1,
  },
  staffBadgeText: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.primaryDark,
  },
  bottomMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  serviceTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  serviceText: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
  },
});
