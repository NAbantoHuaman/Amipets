import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { VeterinaryRequest } from '../../domain/models/request';
import { colors, common, fonts, spacing } from '../theme';
import { formatRelative, formatTime } from '../utils/date';
import { PRIORITY_META, SERVICE_META, SPECIES_META } from '../utils/requestMeta';
import { describeRequest } from '../utils/requests';
import { StatusChip } from './Chips';
import { PetAvatar } from './PetAvatar';
import { PressableScale } from './PressableScale';

interface Props {
  request: VeterinaryRequest;
  onPress: (id: string) => void;
}

function RequestCardBase({ request, onPress }: Props) {
  const service = SERVICE_META[request.tipoServicio];
  const priority = PRIORITY_META[request.prioridad];
  const speciesLabel = SPECIES_META[request.especie ?? 'OTRO']?.label ?? 'Mascota';
  const isUrgent = request.prioridad === 'URGENTE' && request.estado !== 'FINALIZADO';
  const isDone = request.estado === 'FINALIZADO';
  const stripeColor = isDone ? colors.borderStrong : priority.color;

  return (
    <PressableScale
      testID={`request-card-${request.id}`}
      onPress={() => onPress(request.id)}
      accessibilityRole="button"
      accessibilityLabel={describeRequest(request)}
      accessibilityHint="Abre el detalle de la solicitud"
      style={[styles.card, isUrgent && styles.urgent]}
    >
      <View style={[styles.priorityStripe, { backgroundColor: stripeColor }]} />

      <View style={styles.headerSection}>
        <PetAvatar
          species={request.especie}
          breed={request.raza}
          size={56}
          shape="rounded"
          muted={isDone}
        />

        <View style={styles.headerBody}>
          <View style={styles.titleRow}>
            <Text style={styles.petName} numberOfLines={1}>
              {request.mascotaNombre}
            </Text>
            <StatusChip status={request.estado} size="sm" />
          </View>

          <Text style={styles.speciesLine} numberOfLines={1}>
            {speciesLabel}
            {request.raza ? ` · ${request.raza}` : ''}
          </Text>

          <View style={styles.clinicalRow}>
            <View style={styles.inlineMeta}>
              <Ionicons name={service.icon} size={13} color={service.color} />
              <Text style={styles.serviceText} numberOfLines={1}>
                {service.label}
              </Text>
            </View>
            <Text style={styles.dotSep}>·</Text>
            <View style={styles.inlineMeta}>
              <View style={[styles.priorityDot, { backgroundColor: priority.color }]} />
              <Text style={[styles.priorityText, { color: priority.color }]} numberOfLines={1}>
                Prioridad {priority.label.toLowerCase()}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.footerSection}>
        <View style={styles.footerRow}>
          <View style={styles.footerLeft}>
            <Ionicons name="person-outline" size={13} color={colors.textMuted} />
            <Text style={styles.tutorText} numberOfLines={1}>
              Tutor: {request.clienteNombre}
            </Text>
          </View>
          <View style={styles.footerRight}>
            <Text style={styles.dateText} numberOfLines={1}>
              {formatRelative(request.fechaRegistro)} · {formatTime(request.fechaRegistro)}
            </Text>
            {!request.registradoPor && (
              <Ionicons name="chevron-forward" size={15} color={colors.textMuted} />
            )}
          </View>
        </View>

        {request.registradoPor ? (
          <View style={styles.footerRow}>
            <View style={styles.footerLeft}>
              <Ionicons name="id-card-outline" size={13} color={colors.primaryDark} />
              <Text style={styles.staffText} numberOfLines={1}>
                Atendido por: {request.registradoPor}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={15} color={colors.textMuted} />
          </View>
        ) : null}
      </View>
    </PressableScale>
  );
}

export const RequestCard = memo(RequestCardBase);

const styles = StyleSheet.create({
  card: {
    ...common.card,
    padding: 0,
    overflow: 'hidden',
    position: 'relative',
  },
  urgent: {
    borderColor: colors.dangerBorder,
  },
  priorityStripe: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    zIndex: 1,
  },
  headerSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm + 2,
    paddingRight: spacing.md,
    paddingLeft: spacing.md + 4,
  },
  headerBody: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  petName: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.text,
    flex: 1,
  },
  speciesLine: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  clinicalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 1,
  },
  inlineMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  serviceText: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    color: colors.text,
  },
  dotSep: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.textMuted,
  },
  priorityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  priorityText: {
    fontFamily: fonts.semibold,
    fontSize: 12,
  },
  divider: {
    height: 1,
    backgroundColor: colors.divider,
  },
  footerSection: {
    backgroundColor: colors.surfaceWarm,
    paddingVertical: spacing.sm,
    paddingRight: spacing.md,
    paddingLeft: spacing.md + 4,
    gap: 4,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  footerLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  footerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
  },
  tutorText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSecondary,
    flex: 1,
  },
  dateText: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  staffText: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    color: colors.primaryDark,
    flex: 1,
  },
});
