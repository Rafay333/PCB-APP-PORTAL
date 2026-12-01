import { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { User } from '../../types/api';
import { colors } from '../../theme';

export function EmployeePicker({
  visible,
  employees,
  onClose,
  onSelect,
}: {
  visible: boolean;
  employees: User[];
  onClose: () => void;
  onSelect: (employee: User) => void;
}) {
  const [query, setQuery] = useState('');
  const visibleRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter((person) =>
      `${person.fullName} ${person.employeeId} ${person.cnic ?? ''} ${person.department ?? ''}`
        .toLowerCase()
        .includes(q),
    );
  }, [employees, query]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <View style={styles.bar}>
          <Text style={styles.title}>Choose employee</Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Ionicons name="close" size={24} color={colors.text} />
          </Pressable>
        </View>
        <View style={styles.search}>
          <Ionicons name="search" size={18} color={colors.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Name, CNIC, or employee id"
            placeholderTextColor={colors.textSecondary}
            style={styles.input}
            autoCorrect={false}
          />
        </View>
        <FlatList
          data={visibleRows}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.empty}>No employees match.</Text>}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => {
                onSelect(item);
                onClose();
              }}
              style={styles.row}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.fullName}</Text>
                <Text style={styles.meta}>
                  {item.employeeId}
                  {item.department ? ` · ${item.department}` : ''}
                  {item.faceRegistered ? ' · Face registered' : ' · Not enrolled'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.primaryDark} />
            </Pressable>
          )}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F7F8F7', paddingTop: 18 },
  bar: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { fontSize: 20, fontWeight: '800', color: colors.primaryDark },
  search: {
    marginHorizontal: 16,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
  },
  input: { flex: 1, height: 46, color: colors.text, fontSize: 15 },
  list: { padding: 16, paddingTop: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 10,
  },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  meta: { marginTop: 3, fontSize: 12.5, color: colors.textSecondary },
  empty: { textAlign: 'center', color: colors.textSecondary, marginTop: 24 },
});
