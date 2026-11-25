import { Image, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '../theme';

interface HeaderProps {
  title?: string;
  subtitle?: string;
}

export function Header({ title = 'PCB Smart Employee', subtitle }: HeaderProps) {
  return (
    <View style={styles.wrap}>
      <Image source={require('../../assets/images/logo.png')} style={styles.logo} />
      <View style={styles.textWrap}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  logo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background,
  },
  textWrap: {
    flex: 1,
  },
  title: {
    ...typography.h3,
    color: colors.textInverse,
  },
  subtitle: {
    ...typography.caption,
    color: colors.primaryLight,
    marginTop: 2,
  },
});
