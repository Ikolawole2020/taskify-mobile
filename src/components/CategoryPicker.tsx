import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, getCategoryIcon } from '../constants/theme';

export type CategoryOption = { id: number | string; name: string };

type Props = {
  visible: boolean;
  onClose: () => void;
  options: CategoryOption[];
  /** Name of the currently selected option (for the checkmark highlight). */
  selectedName?: string;
  onSelect: (option: CategoryOption) => void;
  title?: string;
};

/**
 * Bottom-sheet category dropdown. On mobile, an over-long horizontal chip row
 * forces users to scroll back and forth; this gives every category a tappable
 * row in one vertical list that covers the screen content.
 */
export default function CategoryPicker({
  visible,
  onClose,
  options,
  selectedName,
  onSelect,
  title = 'Select a category',
}: Props) {
  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.handle} />
          <Text style={styles.title}>{title}</Text>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {options.map((opt) => {
              const selected = opt.name === selectedName;
              return (
                <TouchableOpacity
                  key={String(opt.id)}
                  style={styles.row}
                  activeOpacity={0.6}
                  onPress={() => {
                    onSelect(opt);
                    onClose();
                  }}
                >
                  <Text style={styles.rowIcon}>
                    {opt.name === 'All' ? '🏠' : getCategoryIcon(opt.name)}
                  </Text>
                  <Text style={[styles.rowText, selected && styles.rowTextActive]}>{opt.name}</Text>
                  {selected && <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingBottom: 28,
    paddingTop: 8,
    maxHeight: '75%',
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.borderLight,
    marginBottom: 12,
  },
  title: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '700',
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  list: {
    flexGrow: 0,
    paddingHorizontal: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  rowIcon: {
    fontSize: 18,
  },
  rowText: {
    flex: 1,
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  rowTextActive: {
    color: Colors.text,
    fontWeight: '700',
  },
});