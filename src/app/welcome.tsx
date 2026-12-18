import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bouncy } from '@/components/bouncy';
import { Fox } from '@/components/fox';
import { Pic } from '@/components/pic';
import { Txt } from '@/components/txt';
import { Colors, Fonts, Radius, Spacing, cardShadow, raised } from '@/constants/theme';
import { say } from '@/content/learning';
import { useMenuMusic } from '@/hooks/use-menu-music';
import { speak } from '@/lib/audio';
import { setSettings, usePath } from '@/lib/path';

/**
 * The first launch. The fox says hello and explains the daily path, out loud. Then a grown-up
 * types the child's name (shown on the path, since the narrator can't say a name it hasn't
 * recorded) and picks how many games a path has. Both can be changed later on the grown-ups
 * screen.
 */
export default function Welcome() {
  useMenuMusic();
  const insets = useSafeAreaInsets();
  const { settings } = usePath();
  const [step, setStep] = useState<'hello' | 'grown-up'>('hello');
  const [name, setName] = useState(settings.childName);
  const [length, setLength] = useState(settings.length);

  useEffect(() => {
    speak(say.line(step === 'hello' ? 'welcomeHello' : 'welcomeGrownUp'));
  }, [step]);

  const start = () => {
    setSettings({ childName: name.trim(), length, welcomed: true });
    router.replace('/');
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + Spacing.xl, paddingBottom: insets.bottom + Spacing.lg }]} keyboardShouldPersistTaps="handled">
        {step === 'hello' ? (
          <Animated.View key="hello" entering={FadeIn.duration(500)} style={styles.center}>
            <Fox pose="wave" size={180} />
            <View style={styles.path}>
              {['basket', 'lion', 'balloon'].map((picture, i) => (
                <Animated.View key={picture} entering={FadeInDown.delay(600 + i * 250).springify()} style={styles.stop}>
                  <Pic name={picture} size={44} />
                </Animated.View>
              ))}
              {/* The tilt sits on an inner view: the entrance animation owns the outer view's transform. */}
              <Animated.View entering={FadeInDown.delay(1400).springify()}>
                <View style={[styles.stop, styles.sticker]}>
                  <Pic name="unicorn" size={44} />
                </View>
              </Animated.View>
            </View>
            <Bouncy accessibilityLabel="Next" sound={false} style={styles.go} onPress={() => setStep('grown-up')}>
              <Txt size={30} weight="heavy" color={Colors.white}>
                Next
              </Txt>
              <Pic name="footprints" size={36} />
            </Bouncy>
          </Animated.View>
        ) : (
          <Animated.View key="grown-up" entering={FadeIn.duration(400)} style={styles.card}>
            <View style={styles.row}>
              <Pic name="lock" size={28} />
              <Txt size={24} weight="heavy">
                For grown-ups
              </Txt>
            </View>
            <Txt size={16} weight="regular" color={Colors.textSoft}>
              Each day the fox gives a short path of games in the same order: a warm-up, learning, then breathing. Each
              game takes about three minutes, and a finished path earns a sticker. You can change these later on the
              grown-ups screen.
            </Txt>
            <Txt size={17} weight="bold">
              Your child&apos;s name
            </Txt>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Name (optional)"
              placeholderTextColor={Colors.textSoft}
              autoCapitalize="words"
              autoCorrect={false}
              maxLength={20}
              returnKeyType="done"
              style={styles.input}
              accessibilityLabel="Your child's name"
            />
            <Txt size={17} weight="bold">
              Games in a path
            </Txt>
            <View style={styles.row}>
              {([3, 4] as const).map((n) => (
                <Bouncy key={n} accessibilityLabel={`${n} games`} style={[styles.choice, length === n && styles.choiceOn]} onPress={() => setLength(n)}>
                  <Txt size={18} weight="heavy" color={length === n ? Colors.white : Colors.text}>
                    {n} games
                  </Txt>
                </Bouncy>
              ))}
            </View>
            <Bouncy accessibilityLabel="Start" sound={false} style={[styles.go, styles.start]} onPress={start}>
              <Txt size={26} weight="heavy" color={Colors.white}>
                Start
              </Txt>
            </Bouncy>
          </Animated.View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.lg },
  center: { alignItems: 'center', gap: Spacing.xl },
  path: { flexDirection: 'row', gap: Spacing.md },
  stop: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF8E8', borderWidth: 2.5, borderColor: Colors.ink },
  sticker: { backgroundColor: '#FFF1B8', transform: [{ rotate: '-8deg' }] },
  go: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.md, paddingHorizontal: Spacing.xl, height: 80, borderRadius: 40, backgroundColor: '#3F8F5A', borderWidth: 2.5, borderColor: Colors.ink, ...raised(Colors.ink, 5) },
  start: { alignSelf: 'center', marginTop: Spacing.sm, minWidth: 200 },
  card: { width: '100%', maxWidth: 560, gap: Spacing.md, padding: Spacing.lg, borderRadius: Radius.xl, backgroundColor: Colors.card, borderWidth: 2.5, borderColor: Colors.ink, ...cardShadow },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  input: { height: 56, borderRadius: 16, paddingHorizontal: Spacing.md, fontSize: 20, fontFamily: Fonts.bold, color: Colors.text, backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: Colors.edge },
  choice: { paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm, borderRadius: 999, backgroundColor: Colors.brandSoft },
  choiceOn: { backgroundColor: Colors.brand },
});
