/**
 * 시작 화면(목업 ⓪). 휴대폰의 기본 시작 화면(아이콘만)에서 이어지도록 같은 자리에 같은 아이콘을 두고,
 * 아이콘이 살짝 커지며 또렷해지고 '평안성경'과 한 줄 소개가 아래에서 떠오른다.
 * 앱 준비가 끝나고(ready) 짧은 최소 시간이 지나면 부드럽게 사라진다.
 * 휴대폰에서 '애니메이션 줄이기'를 켰으면 움직이지 않는다.
 */
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { useTheme } from './useTheme';

/** 시작 화면 아이콘 크기(app.json expo-splash-screen imageWidth와 같다) */
const ICON = 140;
/** 움직임이 보이도록 최소한 보여 주는 시간(ms) */
const MIN_SHOW = 1100;
/** 앱 준비 신호가 오지 않아도 이 시간이 지나면 걷는다(ms) */
const MAX_SHOW = 4000;

type Props = {
  /** 앱 화면이 준비됐는지 */
  ready: boolean;
  /** 처음 그려졌을 때(휴대폰 기본 시작 화면을 이때 걷는다) */
  onShown?: () => void;
  /** 다 사라졌을 때 */
  onDone: () => void;
};

export function LaunchScreen({ ready, onShown, onDone }: Props) {
  const { c } = useTheme();
  // 움직임 값은 처음 한 번만 만든다(그리는 중에 ref를 읽지 않도록 useState로 둔다).
  const [icon] = useState(() => new Animated.Value(0));
  const [title] = useState(() => new Animated.Value(0));
  const [sub] = useState(() => new Animated.Value(0));
  const [fade] = useState(() => new Animated.Value(1));
  const [minPassed, setMinPassed] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const leaving = useRef(false);

  useEffect(() => {
    let cancelled = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) return;
      if (reduce) {
        icon.setValue(1);
        title.setValue(1);
        sub.setValue(1);
        return;
      }
      const ease = Easing.out(Easing.cubic);
      Animated.parallel([
        Animated.timing(icon, { toValue: 1, duration: 600, easing: ease, useNativeDriver: true }),
        Animated.timing(title, { toValue: 1, duration: 450, delay: 250, easing: ease, useNativeDriver: true }),
        Animated.timing(sub, { toValue: 1, duration: 450, delay: 450, easing: ease, useNativeDriver: true }),
      ]).start();
    });
    const min = setTimeout(() => setMinPassed(true), MIN_SHOW);
    const max = setTimeout(() => setTimedOut(true), MAX_SHOW);
    return () => {
      cancelled = true;
      clearTimeout(min);
      clearTimeout(max);
    };
  }, [icon, title, sub]);

  useEffect(() => {
    if (leaving.current || !((ready && minPassed) || timedOut)) return;
    leaving.current = true;
    Animated.timing(fade, { toValue: 0, duration: 300, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() => onDone());
  }, [ready, minPassed, timedOut, fade, onDone]);

  const rise = (v: Animated.Value) => ({
    opacity: v,
    transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
  });

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, { backgroundColor: c.paper, opacity: fade }]}
      onLayout={onShown}
      accessibilityLabel="평안성경을 여는 중"
      importantForAccessibility="yes">
      <View style={styles.center} pointerEvents="none">
        <Animated.View
          style={{
            opacity: icon.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }),
            transform: [{ scale: icon.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }],
          }}>
          <Image source={require('../../assets/images/splash-icon.png')} style={styles.icon} accessibilityIgnoresInvertColors />
        </Animated.View>
      </View>
      <View style={styles.texts} pointerEvents="none">
        <Animated.View style={rise(title)}>
          <AppText variant="ui-headline">평안성경</AppText>
        </Animated.View>
        <Animated.View style={rise(sub)}>
          <AppText tone="ink-muted">큰 글씨로 편하게 읽는 성경</AppText>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  icon: { width: ICON, height: ICON },
  // 아이콘 아래(가운데에서 아이콘 반 + 여백만큼 아래)에 이름과 소개를 둔다.
  texts: { position: 'absolute', left: 0, right: 0, top: '50%', marginTop: ICON / 2 + 22, alignItems: 'center', gap: 6 },
});
