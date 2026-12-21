import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bouncy } from '@/components/bouncy';
import { Txt } from '@/components/txt';
import { Colors, Fonts, Spacing, cardShadow } from '@/constants/theme';
import { NUMBER_WORDS, say } from '@/content/learning';
import STORIES from '@/content/stories.json';
import { speak } from '@/lib/audio';
import { setSettings, usePath } from '@/lib/path';
import { dayNumber } from '@/lib/path-plan';
import { Pic } from '@/components/pic';
import { randomInt, shuffle } from '@/lib/random';

const SITE = 'https://pdavies88.github.io/haileys-learning-land';

const CREDITS = [
  { what: 'Pictures', who: 'Hand-drawn style art generated with FLUX 3 Image Klein (FLUX Kommunity License) and FLUX.1 [schnell] (Apache License 2.0) by Black Forest Labs.' },
  { what: 'Coloring pages', who: 'Hand-drawn line art generated with FLUX 3 Image Klein by Black Forest Labs (FLUX Kommunity License).' },
  { what: 'Sound effects and jingles', who: 'Kenney (kenney.nl), Creative Commons CC0.' },
  { what: 'Music', who: 'Schumann, Kinderszenen, recorded by Musopen (public domain). Bach, Goldberg Aria, played by Kimiko Ishizaka (CC0).' },
  { what: 'Voice', who: 'Generated with the open-source Qwen3-TTS model by Alibaba Cloud, Apache License 2.0.' },
  { what: 'Font', who: 'Fredoka by Milena Brandão, SIL Open Font License.' },
  { what: 'Sight words', who: 'The Dolch word list.' },
];

function newGate() {
  const first = randomInt(1, 9);
  let second = randomInt(1, 9);
  if (second === first) second = (second % 9) + 1;
  return { answer: [first, second], digits: shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]) };
}

/**
 * A parental gate, then information for grown-ups. The gate asks for two numbers written as
 * words, which a young child who can't read yet can't follow by chance.
 */
export default function GrownUps() {
  const insets = useSafeAreaInsets();
  const [gate, setGate] = useState(newGate);
  const [entered, setEntered] = useState<number[]>([]);
  const [open, setOpen] = useState(false);
  const { settings, stickers } = usePath();
  // The last seven days, oldest first, and which of them had a finished path.
  const today = dayNumber();
  const finished = new Set(stickers.map((s) => s.day));
  const week = Array.from({ length: 7 }, (_, i) => today - 6 + i);

  const press = (digit: number) => {
    const next = [...entered, digit];
    if (next[next.length - 1] !== gate.answer[next.length - 1]) {
      setEntered([]);
      setGate(newGate());
      speak(say.line('grownUps'));
      return;
    }
    if (next.length === gate.answer.length) setOpen(true);
    else setEntered(next);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ padding: Spacing.lg, paddingTop: Spacing.lg, paddingBottom: insets.bottom + Spacing.xl, gap: Spacing.md }}>
      <View style={styles.top}>
        <Txt size={28} weight="heavy">
          For grown-ups
        </Txt>
        <Bouncy accessibilityLabel="Close" style={styles.close} onPress={() => router.back()}>
          <Txt size={18} color={Colors.purpleDark}>
            Close
          </Txt>
        </Bouncy>
      </View>

      {!open ? (
        <View style={[styles.card, { alignItems: 'center' }]}>
          <Txt size={18} weight="regular" color={Colors.textSoft} style={{ textAlign: 'center' }}>
            To continue, tap the numbers
          </Txt>
          <Txt size={26} weight="heavy" style={{ textAlign: 'center' }}>
            {NUMBER_WORDS[gate.answer[0]]}, then {NUMBER_WORDS[gate.answer[1]]}
          </Txt>
          <View style={styles.pad}>
            {gate.digits.map((digit) => (
              <Bouncy key={digit} accessibilityLabel={String(digit)} style={styles.key} onPress={() => press(digit)}>
                <Txt size={28} weight="heavy" color={Colors.purpleDark}>
                  {digit}
                </Txt>
              </Bouncy>
            ))}
          </View>
        </View>
      ) : (
        <>
          <View style={styles.card}>
            <Txt size={20} weight="heavy">
              This week
            </Txt>
            <View style={styles.week}>
              {week.map((day) => {
                const date = new Date(day * 86_400_000);
                const label = ['S', 'M', 'T', 'W', 'T', 'F', 'S'][date.getUTCDay()];
                return (
                  <View key={day} style={styles.day}>
                    <View style={[styles.dayDot, finished.has(day) && styles.dayDone, day === today && styles.dayToday]}>
                      {finished.has(day) ? <Pic name="check" size={22} /> : null}
                    </View>
                    <Txt size={14} weight="bold" color={Colors.textSoft}>
                      {label}
                    </Txt>
                  </View>
                );
              })}
            </View>
            <Txt size={15} weight="regular" color={Colors.textSoft}>
              {finished.size === 0
                ? 'No paths finished yet. Each finished path adds a sticker to the sticker book.'
                : `${week.filter((d) => finished.has(d)).length} of the last 7 days finished · ${stickers.length} sticker${stickers.length === 1 ? '' : 's'} in all`}
            </Txt>
          </View>
          <View style={styles.card}>
            <Txt size={20} weight="heavy">
              Daily path
            </Txt>
            <Txt size={16} weight="regular" color={Colors.textSoft}>
              Each day the fox gives a short path of games in the same order: a warm-up, learning, then breathing.
              Each game takes about three minutes. Finishing the path adds a sticker to the sticker book. Nothing
              resets if a day is missed.
            </Txt>
            <Txt size={17} weight="bold">
              Child&apos;s name
            </Txt>
            <TextInput
              value={settings.childName}
              onChangeText={(childName) => setSettings({ childName })}
              placeholder="Name (optional)"
              placeholderTextColor={Colors.textSoft}
              autoCapitalize="words"
              autoCorrect={false}
              maxLength={20}
              style={styles.input}
              accessibilityLabel="Child's name"
            />
            <Txt size={17} weight="bold">
              Games in a path
            </Txt>
            <View style={styles.choices}>
              {([3, 4] as const).map((n) => (
                <Bouncy key={n} accessibilityLabel={`${n} games`} style={[styles.choice, settings.length === n && styles.choiceOn]} onPress={() => setSettings({ length: n })}>
                  <Txt size={18} weight="heavy" color={settings.length === n ? Colors.white : Colors.text}>
                    {n} games
                  </Txt>
                </Bouncy>
              ))}
            </View>
            <Txt size={17} weight="bold">
              All games
            </Txt>
            <View style={styles.choices}>
              {[
                { value: false, label: 'After the path' },
                { value: true, label: 'Any time' },
              ].map((o) => (
                <Bouncy key={o.label} accessibilityLabel={o.label} style={[styles.choice, settings.freePlayBeforePath === o.value && styles.choiceOn]} onPress={() => setSettings({ freePlayBeforePath: o.value })}>
                  <Txt size={18} weight="heavy" color={settings.freePlayBeforePath === o.value ? Colors.white : Colors.text}>
                    {o.label}
                  </Txt>
                </Bouncy>
              ))}
            </View>
          </View>
          <View style={styles.card}>
            <Txt size={20} weight="heavy">
              Sound
            </Txt>
            <Txt size={17} weight="bold">
              Background melody
            </Txt>
            <View style={styles.choices}>
              {[
                { value: true, label: 'On' },
                { value: false, label: 'Off' },
              ].map((o) => (
                <Bouncy key={o.label} accessibilityLabel={`Melody ${o.label}`} style={[styles.choice, settings.music === o.value && styles.choiceOn]} onPress={() => setSettings({ music: o.value })}>
                  <Txt size={18} weight="heavy" color={settings.music === o.value ? Colors.white : Colors.text}>
                    {o.label}
                  </Txt>
                </Bouncy>
              ))}
            </View>
          </View>
          <View style={styles.card}>
            <Txt size={20} weight="heavy">
              About this app
            </Txt>
            <Txt size={17} weight="regular">
              Hailey&apos;s Learning Land is a learning app for children aged 4 to 7, built to suit children with ADHD:
              short games, the same routine every day, spoken instructions and calm screens. It covers letter tracing,
              reading and spelling, letter sounds, picture books, counting and sums, shapes, memory, puzzles and
              patterns, cooking, music, drawing, stories, and calming games. There are no ads, no in-app purchases and
              no accounts.
            </Txt>
          </View>
          <View style={styles.card}>
            <Txt size={20} weight="heavy">
              Privacy
            </Txt>
            <Txt size={17} weight="regular">
              The app works completely offline. It keeps the daily path, the sticker book and these settings on this
              device only. It collects no information, sends nothing anywhere, has no analytics or tracking, and never
              connects to the internet unless you open one of the links below.
            </Txt>
            <Bouncy accessibilityLabel="Privacy policy" style={styles.link} onPress={() => WebBrowser.openBrowserAsync(`${SITE}/privacy/`)}>
              <Txt size={17} color={Colors.purpleDark}>
                Privacy policy
              </Txt>
            </Bouncy>
            <Bouncy accessibilityLabel="Help and support" style={styles.link} onPress={() => WebBrowser.openBrowserAsync(`${SITE}/support/`)}>
              <Txt size={17} color={Colors.purpleDark}>
                Help and support
              </Txt>
            </Bouncy>
            <Txt size={14} weight="regular" color={Colors.textSoft}>
              These links need an internet connection.
            </Txt>
          </View>
          <View style={styles.card}>
            <Txt size={20} weight="heavy">
              Thank you
            </Txt>
            <Txt size={15} weight="regular" color={Colors.textSoft}>
              This app is built from free, openly licensed work by these people and groups.
            </Txt>
            {CREDITS.map((credit) => (
              <View key={credit.what} style={styles.credit}>
                <Txt size={16} weight="bold">
                  {credit.what}
                </Txt>
                <Txt size={15} weight="regular">
                  {credit.who}
                </Txt>
              </View>
            ))}
            <Txt size={16} weight="bold" style={{ marginTop: Spacing.sm }}>
              Story shelf books
            </Txt>
            <Txt size={15} weight="regular">
              From Book Dash (bookdash.org), licensed under Creative Commons Attribution 4.0. Pictures were resized and narration
              was added for this app.
            </Txt>
            {STORIES.map((story) => (
              <Txt key={story.slug} size={14} weight="regular" color={Colors.textSoft}>
                {story.title}: {story.credit}
              </Txt>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  close: { paddingVertical: Spacing.sm, paddingHorizontal: Spacing.md, borderRadius: 999, backgroundColor: Colors.white, ...cardShadow },
  card: { backgroundColor: Colors.white, borderRadius: 24, padding: Spacing.lg, gap: Spacing.sm, ...cardShadow },
  pad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: Spacing.sm, marginTop: Spacing.md, maxWidth: 320 },
  key: { width: 80, height: 72, borderRadius: 20, backgroundColor: Colors.sky, alignItems: 'center', justifyContent: 'center' },
  link: { paddingVertical: Spacing.sm },
  input: { height: 52, borderRadius: 14, paddingHorizontal: Spacing.md, fontSize: 18, fontFamily: Fonts.bold, color: Colors.text, backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: Colors.edge },
  week: { flexDirection: 'row', justifyContent: 'space-between', maxWidth: 420 },
  day: { alignItems: 'center', gap: 4 },
  dayDot: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.brandSoft },
  dayDone: { backgroundColor: '#E3F6E8' },
  dayToday: { borderWidth: 2.5, borderColor: Colors.ink },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  choice: { paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm, borderRadius: 999, backgroundColor: Colors.brandSoft },
  choiceOn: { backgroundColor: Colors.brand },
  credit: { gap: 2 },
});
