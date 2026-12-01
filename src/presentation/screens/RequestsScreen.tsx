import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CardListSkeleton, EmptyState, FadeInView, FilterOption, FilterTabs, PawBackdrop, PressableScale, RequestCard, SearchBar } from '../components';
import { useRequests } from '../context/RequestsContext';
import { Priority, PRIORITIES, RequestStatus, REQUEST_STATUSES } from '../../domain/models/request';
import { RootStackParamList, TabParamList } from '../navigation/types';
import { colors, common, fonts, radius, spacing, typography } from '../theme';
import { animateListLayout } from '../utils/layoutAnimation';
import { PRIORITY_META, STATUS_META } from '../utils/requestMeta';
import { countByStatus, filterRequests, sortByAttentionOrder } from '../utils/requests';

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Requests'>,
  NativeStackScreenProps<RootStackParamList>
>;

type StatusFilter = RequestStatus | 'TODOS';
type PriorityFilter = Priority | 'TODAS';

export function RequestsScreen({ navigation, route }: Props) {
  const {
    requests,
    loading,
    isOnline,
    refreshRequests,
    syncRequestsNow,
  } = useRequests();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('TODOS');
  const [priority, setPriority] = useState<PriorityFilter>('TODAS');
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshRequests();
      if (isOnline) {
        await syncRequestsNow(false);
      }
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const params = route.params;
    if (!params?.nonce) return;
    setStatus(params.status ?? 'TODOS');
    setPriority(params.priority ?? 'TODAS');
    setQuery('');
  }, [route.params]);

  const counts = useMemo(() => countByStatus(requests), [requests]);

  const visible = useMemo(
    () => sortByAttentionOrder(filterRequests(requests, { query, status, priority })),
    [requests, query, status, priority],
  );

  const statusOptions: FilterOption<StatusFilter>[] = [
    { value: 'TODOS', label: 'Todas', count: requests.length },
    ...REQUEST_STATUSES.map((s) => ({ value: s, label: STATUS_META[s].label, count: counts[s] })),
  ];

  const priorityOptions: FilterOption<PriorityFilter>[] = [
    { value: 'TODAS', label: 'Todas las prioridades', icon: 'options-outline' },
    ...PRIORITIES.map((p) => ({
      value: p,
      label: PRIORITY_META[p].label,
      color: PRIORITY_META[p].color,
      icon: PRIORITY_META[p].icon,
    })),
  ];

  const hasFilters = query.trim() !== '' || status !== 'TODOS' || priority !== 'TODAS';
  const handleQueryChange = (next: string) => {
    animateListLayout();
    setQuery(next);
  };
  const handleStatusChange = (next: StatusFilter) => {
    animateListLayout();
    setStatus(next);
  };
  const handlePriorityChange = (next: PriorityFilter) => {
    animateListLayout();
    setPriority(next);
  };
  const clearFilters = () => {
    animateListLayout();
    setQuery('');
    setStatus('TODOS');
    setPriority('TODAS');
  };

  const openDetail = (id: string) => navigation.navigate('RequestDetail', { requestId: id });
  const openCreate = () => navigation.navigate('CreateRequest');

  const renderEmpty = () => {
    if (loading) {
      return (
        <View style={styles.skeletonWrap}>
          <CardListSkeleton count={4} variant="request" />
        </View>
      );
    }
    if (requests.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <EmptyState
            illustration="clinic"
            title="No hay solicitudes registradas"
            message="Cuando llegue un paciente, registra su solicitud para hacer seguimiento de su atención."
            actionLabel="Crear solicitud"
            onAction={openCreate}
          />
        </View>
      );
    }
    return (
      <View style={styles.emptyContainer}>
        <EmptyState
          icon="search-outline"
          title="Sin resultados"
          message={
            query
              ? `No encontramos solicitudes para “${query.trim()}”. Prueba con el nombre de la mascota, del cliente o el teléfono.`
              : 'Ninguna solicitud coincide con los filtros seleccionados.'
          }
          actionLabel="Limpiar filtros"
          onAction={clearFilters}
        />
      </View>
    );
  };

  return (
    <SafeAreaView style={common.screen} edges={['top']}>
      <PawBackdrop variant="list" />
      <View style={styles.container}>
        <FadeInView delay={30} distance={8}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerSubtitle}>Admisión y Triaje</Text>
              <Text style={typography.title} accessibilityRole="header">
                Solicitudes
              </Text>
            </View>
            <View style={styles.headerActions}>
              <PressableScale
                onPress={() => navigation.navigate('Calendar')}
                style={styles.calendarPill}
                accessibilityRole="button"
                accessibilityLabel="Abrir calendario clínico"
                testID="requests-calendar"
              >
                <Ionicons name="calendar-outline" size={16} color={colors.primaryDark} />
                <Text style={styles.calendarPillText}>Agenda</Text>
              </PressableScale>
              <PressableScale
                onPress={openCreate}
                style={styles.addButton}
                accessibilityRole="button"
                accessibilityLabel="Nueva solicitud"
                testID="requests-add"
              >
                <View style={styles.addIcon}>
                  <Ionicons name="add" size={16} color={colors.primary} />
                </View>
                <Text style={styles.addLabel}>Nueva</Text>
              </PressableScale>
            </View>
          </View>
        </FadeInView>

        {!isOnline && (
          <View style={styles.offlineBanner}>
            <Ionicons name="cloud-offline-outline" size={15} color={colors.pending} />
            <Text style={styles.offlineBannerText}>
              Sin conexión · Tus cambios se guardarán automáticamente al volver internet
            </Text>
          </View>
        )}

        <FadeInView delay={70} distance={10}>
          <SearchBar
            value={query}
            onChangeText={handleQueryChange}
            placeholder="Buscar por mascota, cliente o teléfono"
            testID="requests-search"
          />
        </FadeInView>

        <FadeInView delay={110} distance={10}>
          <View style={styles.filters}>
            <FilterTabs options={statusOptions} value={status} onChange={handleStatusChange} accessibilityLabel="Estado" />
            <View style={{ marginTop: spacing.sm }}>
              <FilterTabs
                options={priorityOptions}
                value={priority}
                onChange={handlePriorityChange}
                variant="chips"
                accessibilityLabel="Prioridad"
              />
            </View>
          </View>
        </FadeInView>

        <FlatList
          data={visible}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <FadeInView delay={Math.min(index * 35, 180)} distance={6}>
              <RequestCard request={item} onPress={openDetail} />
            </FadeInView>
          )}
          ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
          ListHeaderComponent={
            visible.length > 0 ? (
              <View style={styles.resultsRow}>
                <Text style={typography.captionStrong}>
                  {visible.length} {visible.length === 1 ? 'solicitud' : 'solicitudes'}
                </Text>
                <View style={styles.sortHint}>
                  <Ionicons name="swap-vertical" size={12} color={colors.textMuted} />
                  <Text style={typography.caption}>Prioridad y llegada</Text>
                </View>
              </View>
            ) : undefined
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={
            hasFilters && visible.length > 0 ? (
              <Text style={styles.footer} onPress={clearFilters} accessibilityRole="button">
                Limpiar filtros
              </Text>
            ) : undefined
          }
          contentContainerStyle={[styles.list, !loading && visible.length === 0 && styles.listEmpty]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing.lg, maxWidth: 640, width: '100%', alignSelf: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    paddingTop: spacing.xs,
    marginBottom: spacing.md,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  calendarPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  calendarPillText: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    color: colors.primaryDark,
  },
  headerSubtitle: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  addButton: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 4 },
  addIcon: {
    width: 26,
    height: 26,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addLabel: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  filters: { marginTop: spacing.md },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.pendingSoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
  },
  offlineBannerText: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.pending,
  },
  list: { paddingTop: spacing.md, paddingBottom: spacing.xxl, flexGrow: 1 },
  listEmpty: { flexGrow: 1, justifyContent: 'center' },
  skeletonWrap: {
    width: '100%',
    paddingTop: spacing.xs,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  resultsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  sortHint: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  footer: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.primary,
    textAlign: 'center',
    marginTop: spacing.lg,
    padding: spacing.xs,
  },
});
