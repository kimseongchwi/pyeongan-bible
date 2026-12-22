/** 동그란 아이콘 버튼(2안, 44dp). 글자가 없으니 화면 읽기 문구(label)를 꼭 준다. */
import { Pressable, StyleSheet } from 'react-native';

import { size } from './tokens';
import { useTheme } from './useTheme';
import { Icon, type IconName } from './Icon';

type Props = { icon: IconName; label: string; onPress: () => void; /** 바탕과 테두리 없이 아이콘만 */ plain?: boolean };

export function IconButton({ icon, label, onPress, plain }: Props) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.button, plain ? null : { backgroundColor: c.surface, borderColor: c.line, borderWidth: 1 }, { opacity: pressed ? 0.7 : 1 }]}>
      <Icon name={icon} size={22} color={c.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: size['touch-min'], height: size['touch-min'], borderRadius: size['touch-min'] / 2, alignItems: 'center', justifyContent: 'center' },
});
