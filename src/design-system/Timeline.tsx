/**
 * Order timeline: vertical list of lifecycle events with states.
 */
import React from 'react';
import {StyleSheet, View} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {Text} from './Text';
import {useTheme} from './theme';

export interface TimelineEvent {
  title: string;
  /** Human-readable time, e.g. "Today, 14:05". */
  time?: string;
  caption?: string;
  state: 'done' | 'current' | 'pending';
}

export function Timeline({events}: {events: TimelineEvent[]}) {
  const theme = useTheme();
  return (
    <View>
      {events.map((event, index) => {
        const isLast = index === events.length - 1;
        const icon =
          event.state === 'done'
            ? 'check-circle'
            : event.state === 'current'
              ? 'radio-button-checked'
              : 'radio-button-unchecked';
        const iconColor =
          event.state === 'done'
            ? theme.palette.semantic.success
            : event.state === 'current'
              ? theme.palette.brand.primary
              : theme.palette.inkMuted;
        return (
          <View key={`${event.title}-${index}`} style={styles.event}>
            <View style={styles.iconColumn}>
              <MaterialIcons name={icon} size={22} color={iconColor} />
              {!isLast ? (
                <View style={[styles.connector, {backgroundColor: theme.palette.border}]} />
              ) : null}
            </View>
            <View style={[styles.body, {paddingBottom: isLast ? 0 : 20}]}>
              <Text variant="subheading" color={event.state === 'pending' ? 'muted' : 'primary'}>
                {event.title}
              </Text>
              {event.time ? (
                <Text variant="caption" color="muted">
                  {event.time}
                </Text>
              ) : null}
              {event.caption ? (
                <Text variant="caption" color="secondary" style={styles.caption}>
                  {event.caption}
                </Text>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  event: {
    flexDirection: 'row',
  },
  iconColumn: {
    alignItems: 'center',
    marginRight: 12,
  },
  connector: {
    width: 2,
    flex: 1,
    minHeight: 20,
    marginTop: 2,
  },
  body: {
    flex: 1,
  },
  caption: {
    marginTop: 2,
  },
});
