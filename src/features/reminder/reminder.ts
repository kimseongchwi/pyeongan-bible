/**
 * 매일 알림(휴대폰 안에서만 울리는 알림, expo-notifications 58.1). 서버로 아무것도 보내지 않는다.
 * - 고른 시각에 날마다 한 번 "오늘 말씀 읽을 시간이에요"를 띄운다.
 * - Android 13부터는 알림 허락을 받아야 하고, 허락 창은 알림 채널을 먼저 만들어야 뜬다.
 * - 웹에서는 쓰지 않는다. 패키지는 쓸 때만 불러온다.
 * - 2026-12-16: 휴대폰에서 확인 전. 시각은 '되도록 그때'(bestEffort)라 몇 분 늦을 수 있다.
 */
import { Platform } from 'react-native';

const CHANNEL = 'daily-reading';

export type ReminderResult = 'ok' | 'denied' | 'unsupported';

const load = () => import('expo-notifications');

/** 앱을 켤 때 한 번: 앱을 보고 있을 때 온 알림도 띄운다. */
export async function prepareReminders(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const Notifications = await load();
    Notifications.setNotificationHandler({
      handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
    });
  } catch (e) {
    console.warn('알림을 준비하지 못함', e);
  }
}

/** minutes(하루의 분) 시각에 날마다 알린다. 앞서 잡아 둔 알림은 지우고 새로 잡는다. */
export async function scheduleReminder(minutes: number): Promise<ReminderResult> {
  if (Platform.OS === 'web') return 'unsupported';
  try {
    const Notifications = await load();
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, { name: '매일 읽기 알림', importance: Notifications.AndroidImportance.DEFAULT });
    }
    let status = await Notifications.getPermissionsAsync();
    if (!status.granted) status = await Notifications.requestPermissionsAsync();
    if (!status.granted) return 'denied';
    await Notifications.cancelAllScheduledNotificationsAsync();
    await Notifications.scheduleNotificationAsync({
      content: { title: '평안성경', body: '오늘 말씀 읽을 시간이에요.' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: Math.floor(minutes / 60), minute: minutes % 60, channelId: CHANNEL },
    });
    return 'ok';
  } catch (e) {
    console.warn('알림을 잡지 못함', e);
    return 'unsupported';
  }
}

export async function cancelReminder(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await (await load()).cancelAllScheduledNotificationsAsync();
  } catch (e) {
    console.warn('알림을 지우지 못함', e);
  }
}
