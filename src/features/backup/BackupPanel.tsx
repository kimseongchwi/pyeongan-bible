/**
 * 기록 백업(설정 > 기록 백업, 2026-12-16).
 * - [기록 내보내기]: 책갈피·형광펜·메모·읽은 기록을 파일 하나로 만들어 휴대폰의 공유 창을 연다. 어디에 둘지는 사용자가 고른다.
 * - [백업 파일에서 되살리기]: 파일을 고르면 지금 기록에 합친다. 있던 기록은 지우지 않는다.
 * 앱이 스스로 기록을 어디로 보내는 일은 없다.
 */
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useUserDb } from '@/data/DataProvider';
import { BackupError, backupCounts, exportBackup, importBackup, parseBackup, type BackupCounts } from '@/data/user/backup';
import { dayKey } from '@/lib/streak';
import { AppText } from '@/ui/AppText';
import { Card } from '@/ui/Card';
import { GroupLabel, LINE_INSET, ListGroup, ListRow } from '@/ui/ListGroup';
import { radius, spacing } from '@/ui/tokens';
import { useTheme } from '@/ui/useTheme';

import { pickBackupFile, saveBackupFile } from './files';

const countText = (c: BackupCounts) => `책갈피 ${c.bookmarks}개, 형광펜 ${c.highlights}개, 메모 ${c.notes}개, 노트 ${c.journal}개`;

const READ_ERRORS: Record<string, string> = {
  'too-large': '파일이 너무 커서 읽지 못했어요.',
  newer: '더 새 버전의 평안성경에서 만든 백업이에요. 앱을 새로 고친 뒤 다시 해 주세요.',
};

export function BackupPanel() {
  const { c } = useTheme();
  const user = useUserDb();
  const [mine, setMine] = useState<BackupCounts | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const refresh = () => exportBackup(user).then((b) => setMine(backupCounts(b)));
  useEffect(() => {
    void exportBackup(user).then((b) => setMine(backupCounts(b)));
  }, [user]);

  const run = async (work: () => Promise<string>) => {
    setBusy(true);
    setMessage('');
    try {
      setMessage(await work());
    } catch (e) {
      console.warn('기록 백업을 하지 못함', e);
      setMessage(e instanceof BackupError ? (READ_ERRORS[e.message] ?? '평안성경 백업 파일이 아니에요. 파일을 다시 골라 주세요.') : '하지 못했어요. 다시 해 주세요.');
    } finally {
      setBusy(false);
    }
  };

  const onExport = () =>
    run(async () => {
      const backup = await exportBackup(user);
      const opened = await saveBackupFile(`평안성경-기록-${dayKey(new Date())}.json`, JSON.stringify(backup));
      return opened ? `${countText(backupCounts(backup))}를 파일에 담았어요. 내 파일이나 드라이브처럼 잃어버리지 않을 곳에 두세요.` : '이 휴대폰에서는 파일을 보낼 수 없어요.';
    });

  const onImport = () =>
    run(async () => {
      const text = await pickBackupFile();
      if (text === null) return '';
      const added = await importBackup(user, parseBackup(text));
      await refresh();
      return added.bookmarks + added.highlights + added.notes + added.journal === 0 ? '새로 들어온 기록이 없어요. 이미 다 있어요.' : `${countText(added)}를 되살렸어요.`;
    });

  const stats: [string, number | undefined][] = [
    ['책갈피', mine?.bookmarks],
    ['형광펜', mine?.highlights],
    ['메모', mine?.notes],
    ['노트', mine?.journal],
  ];

  return (
    <View style={styles.page}>
      <GroupLabel>지금 이 휴대폰의 기록</GroupLabel>
      <Card style={styles.stats} accessibilityLabel={mine ? countText(mine) : undefined}>
        {stats.map(([name, n]) => (
          <View key={name} style={styles.stat}>
            <AppText variant="ui-headline">{n ?? ' '}</AppText>
            <AppText variant="ui-caption" tone="ink-muted">
              {name}
            </AppText>
          </View>
        ))}
      </Card>
      <AppText variant="ui-caption" tone="ink-muted" style={styles.note}>
        기록은 이 휴대폰 안에만 있어요. 휴대폰을 바꾸거나 앱을 지우기 전에 파일로 내보내 두세요.
      </AppText>

      <ListGroup inset={LINE_INSET}>
        <ListRow icon="upload" iconTone="line" title="기록 내보내기" sub="파일 하나에 담아요. 둘 곳은 직접 골라요." disabled={busy} onPress={() => void onExport()} />
        <ListRow icon="download" iconTone="line" title="백업 파일에서 되살리기" sub="지금 기록에 합쳐요. 있던 기록은 지워지지 않아요." disabled={busy} onPress={() => void onImport()} />
      </ListGroup>

      {message ? (
        <View style={[styles.message, { backgroundColor: c['primary-soft'] }]}>
          <AppText accessibilityLiveRegion="polite">{message}</AppText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing['space-2'] },
  stats: { flexDirection: 'row' },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  note: { marginHorizontal: spacing['space-1'], marginBottom: spacing['space-2'] },
  message: { marginTop: spacing['space-2'], padding: 14, borderRadius: radius['radius-md'] },
});
