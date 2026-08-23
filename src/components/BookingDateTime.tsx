import React, { useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Modal,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/theme';

const pad = (n: number) => String(n).padStart(2, '0');
const toYMD = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toHM = (h: number, m: number) => `${pad(h)}:${pad(m)}`;
const formatTime = (h: number, m: number) => {
  const ampm = h >= 12 ? 'PM' : 'AM';
  let hr = h % 12;
  if (hr === 0) hr = 12;
  return `${hr}:${pad(m)} ${ampm}`;
};

type FieldProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

/** Tappable date field that opens a scrollable "next 60 days" selector. */
export function DateField({ value, onChange, placeholder = 'Select date' }: FieldProps) {
  const styles = getStyles();
  const [visible, setVisible] = useState(false);

  const days = useMemo(() => {
    const base = new Date();
    base.setHours(0, 0, 0, 0);
    const arr: Date[] = [];
    for (let i = 0; i < 60; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      arr.push(d);
    }
    return arr;
  }, []);

  const display = value
    ? new Date(value + 'T00:00:00').toLocaleDateString(undefined, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : placeholder;

  return (
    <>
      <TouchableOpacity
        style={styles.field}
        onPress={() => setVisible(true)}
        activeOpacity={0.85}
      >
        <Ionicons name="calendar-outline" size={16} color={Colors.textMuted} />
        <Text style={[styles.fieldText, !value && styles.placeholder]}>{display}</Text>
      </TouchableOpacity>

      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={() => setVisible(false)}
      >
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Date</Text>
              <TouchableOpacity onPress={() => setVisible(false)}>
                <Ionicons name="close" size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.dateStrip}
            >
              {days.map((d) => {
                const ymd = toYMD(d);
                const active = ymd === value;
                return (
                  <TouchableOpacity
                    key={ymd}
                    style={[styles.dateCard, active && styles.dateCardActive]}
                    onPress={() => onChange(ymd)}
                  >
                    <Text style={[styles.dateDow, active && styles.dateActiveText]}>
                      {d.toLocaleDateString(undefined, { weekday: 'short' })}
                    </Text>
                    <Text style={[styles.dateNum, active && styles.dateActiveText]}>
                      {d.getDate()}
                    </Text>
                    <Text style={[styles.dateMon, active && styles.dateActiveText]}>
                      {d.toLocaleDateString(undefined, { month: 'short' })}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <TouchableOpacity style={styles.modalDone} onPress={() => setVisible(false)}>
              <Text style={styles.modalDoneText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

/** Tappable time field that opens a scrollable list of 30-min slots (06:00–22:00). */
export function TimeField({ value, onChange, placeholder = 'Select time' }: FieldProps) {
  const styles = getStyles();
  const [visible, setVisible] = useState(false);

  const slots = useMemo(() => {
    const arr: { h: number; m: number }[] = [];
    for (let h = 6; h <= 22; h++) {
      for (const m of [0, 30]) {
        if (h === 22 && m === 30) break;
        arr.push({ h, m });
      }
    }
    return arr;
  }, []);

  const display = value
    ? (() => {
        const [h, m] = value.split(':').map(Number);
        return formatTime(h, m);
      })()
    : placeholder;

  return (
    <>
      <TouchableOpacity
        style={styles.field}
        onPress={() => setVisible(true)}
        activeOpacity={0.85}
      >
        <Ionicons name="time-outline" size={16} color={Colors.textMuted} />
        <Text style={[styles.fieldText, !value && styles.placeholder]}>{display}</Text>
      </TouchableOpacity>

      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={() => setVisible(false)}
      >
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Time</Text>
              <TouchableOpacity onPress={() => setVisible(false)}>
                <Ionicons name="close" size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.timeScroll}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.timeList}
            >
              {slots.map(({ h, m }) => {
                const hm = toHM(h, m);
                const active = hm === value;
                return (
                  <TouchableOpacity
                    key={hm}
                    style={[styles.timeRow, active && styles.timeRowActive]}
                    onPress={() => onChange(hm)}
                  >
                    <Text style={[styles.timeText, active && styles.timeActiveText]}>
                      {formatTime(h, m)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <TouchableOpacity style={styles.modalDone} onPress={() => setVisible(false)}>
              <Text style={styles.modalDoneText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const getStyles = () =>
  StyleSheet.create({
  field: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceDark,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 44,
  },
  fieldText: {
    flex: 1,
    paddingHorizontal: 8,
    fontSize: 14,
    color: Colors.text,
  },
  placeholder: {
    color: Colors.textMuted,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  modal: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  dateStrip: {
    gap: 10,
    paddingVertical: 4,
  },
  dateCard: {
    width: 62,
    alignItems: 'center',
    backgroundColor: Colors.surfaceDark,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    paddingVertical: 12,
  },
  dateCardActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  dateDow: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  dateNum: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
    marginVertical: 2,
  },
  dateMon: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  dateActiveText: {
    color: '#ffffff',
  },
  timeScroll: {
    maxHeight: 360,
  },
  timeList: {
    gap: 8,
    paddingVertical: 4,
  },
  timeRow: {
    alignItems: 'center',
    backgroundColor: Colors.surfaceDark,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingVertical: 14,
  },
  timeRowActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  timeText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  timeActiveText: {
    color: '#ffffff',
  },
  modalDone: {
    marginTop: 14,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  modalDoneText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
});
