import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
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
 * Bottom-sheet category dropdown with a built-in search box. Replaces the old
 * over-long horizontal chip row: users can type to filter instead of scrolling,
 * and the sheet adapts to the active light/dark theme (styles are rebuilt on
 * every render via getStyles, like the rest of the app).
 */
export default function CategoryPicker({
  visible,
  onClose,
  options,
  selectedName,
  onSelect,
  title = 'Select a category',
}: Props) {
  const [query, setQuery] = useState('');
  const styles = getStyles();

  // Reset the search each time the sheet opens.
  React.useEffect(() => {
    if (visible) setQuery('');
  }, [visible]);

  const q = query.trim().toLowerCase();
  const shown = q
    ? options.filter((o) => o.name.toLowerCase().includes(q))
    : options;

  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.handle} />
          <Text style={styles.title}>{title}</Text>

          <View style={styles.searchBox}>
            <Ionicons name="search" size={16} color={Colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              value={query}
              onChangeText={setQuery}
              placeholder="Search categories..."
              placeholderTextColor={Colors.textMuted}
              autoCorrect={false}
            />
            {query ? (
              <TouchableOpacity onPress={() => setQuery('')} hitSlop={8}>
                <Ionicons name="close-circle" size={16} color={Colors.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>

          {shown.length === 0 ? (
            <Text style={styles.emptyText}>No categories match "{query}".</Text>
          ) : (
            <ScrollView style={styles.list} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {shown.map((opt) => {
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
                    <Text style={[styles.rowText, selected && styles.rowTextActive]}>
                      {opt.name}
                    </Text>
                    {selected && (
                      <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// Rebuilt on every render so Colors.* resolves to the actively-selected palette.
const getStyles = () =>
  StyleSheet.create({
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
      marginBottom: 10,
    },
    searchBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginHorizontal: 16,
      marginBottom: 6,
      backgroundColor: Colors.surfaceDark,
      borderColor: Colors.border,
      borderWidth: 1,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    searchInput: {
      flex: 1,
      color: Colors.text,
      fontSize: 14,
      paddingVertical: 2,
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
    emptyText: {
      color: Colors.textMuted,
      fontSize: 13,
      textAlign: 'center',
      paddingVertical: 24,
    },
  });