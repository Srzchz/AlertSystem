import React, { useRef, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Linking, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useHeaderHeight } from '@react-navigation/elements';
import { useDevice } from '../DeviceContext';
import { api } from '../api';
import { colors, radius, shadow } from '../theme';

const STARTERS = ['What should I do first?', 'They are not responding', 'Is it okay to move them?'];

// Follow-up chat. Answers come from the server, which only uses Red Cross / DOH sourced guidance.
export default function FirstAidChatScreen({ route }) {
  const { incidentId } = route.params || {};
  const { deviceId } = useDevice();
  const headerHeight = useHeaderHeight();
  const listRef = useRef(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState([{
    id: 'hello', role: 'assistant',
    content: incidentId
      ? "Hi, I'm here while help is on the way. Ask me what to do, or tell me what you see. I only give first-aid advice that comes from Red Cross guidance."
      : "Hi! I'm your first-aid buddy. Ask me anything, and I'll only give first-aid advice that comes from Red Cross guidance.",
  }]);

  async function send(question) {
    const q = (question ?? text).trim();
    if (!q || busy) return;
    setText('');
    const next = [...messages, { id: String(Date.now()), role: 'user', content: q }];
    setMessages(next);
    setBusy(true);
    try {
      const out = await api('/first-aid/chat', {
        method: 'POST', deviceId, timeoutMs: 30000, // AI may fail over to another provider, which takes longer
        // skip the greeting; the server only needs the real conversation
        body: { incidentId, messages: next.filter((m) => m.id !== 'hello').map(({ role, content }) => ({ role, content })) },
      });
      const body = [
        out.answer,
        ...out.steps.map((s, i) => `${i + 1}. ${s}`),
        ...(out.avoid?.length ? ['', 'Do NOT:', ...out.avoid.map((a) => `\u2715 ${a}`)] : []),
      ].filter((x) => x !== undefined && x !== null).join('\n');
      setMessages((m) => [...m, { id: `${Date.now()}a`, role: 'assistant', content: body, sources: out.sources, urgentNotice: out.urgentNotice }]);
    } catch (err) {
      setMessages((m) => [...m, { id: `${Date.now()}e`, role: 'assistant', content: err.offline ? 'No connection. Call the infirmary if this is urgent.' : err.message }]);
    } finally {
      setBusy(false);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
    }
  }

  const renderItem = ({ item }) => {
    const mine = item.role === 'user';
    return (
      <View style={[s.bubble, mine ? s.mine : s.theirs]}>
        {!!item.urgentNotice && <Text style={s.urgent}>{item.urgentNotice}</Text>}
        <Text style={[s.text, mine && { color: '#fff' }]}>{item.content}</Text>
        {!!item.sources?.length && (
          <View style={s.sources}>
            {item.sources.map((src) => (
              <TouchableOpacity key={src.id} onPress={() => Linking.openURL(src.url)} accessibilityRole="link">
                <Text style={s.sourceText}>Source: {src.name}, {src.section}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.paper }} behavior="padding" keyboardVerticalOffset={headerHeight}>
      <FlatList
        ref={listRef} data={messages} keyExtractor={(m) => m.id} renderItem={renderItem}
        contentContainerStyle={s.list} keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        ListFooterComponent={busy ? <ActivityIndicator style={{ margin: 12 }} color={colors.green} /> : null}
      />
      {messages.length === 1 && (
        <View style={s.starters}>
          {STARTERS.map((q) => (
            <TouchableOpacity key={q} style={s.starter} onPress={() => send(q)} accessibilityRole="button">
              <Text style={s.starterText}>{q}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
      <Text style={s.disclaimer}>General guidance only, not medical advice. In an emergency call the infirmary.</Text>
      <View style={s.bar}>
        <TextInput
          style={s.input} value={text} onChangeText={setText} placeholder="Ask about first aid..." placeholderTextColor="#8A998D"
          maxLength={500} multiline returnKeyType="send" onSubmitEditing={() => send()} accessibilityLabel="Ask the first-aid assistant"
        />
        <TouchableOpacity style={[s.sendBtn, (!text.trim() || busy) && { opacity: 0.5 }]} disabled={!text.trim() || busy} onPress={() => send()} accessibilityRole="button" accessibilityLabel="Send">
          <Ionicons name="send" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  list: { padding: 16, paddingBottom: 8 },
  bubble: { maxWidth: '88%', borderRadius: radius.md, padding: 12, marginBottom: 10 },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.green },
  theirs: { alignSelf: 'flex-start', backgroundColor: '#fff', ...shadow, shadowOpacity: 0.06 },
  text: { fontSize: 16, lineHeight: 23, color: colors.ink },
  urgent: { color: colors.alertDark, fontWeight: '700', marginBottom: 6, fontSize: 14 },
  sources: { marginTop: 8, gap: 2 },
  sourceText: { fontSize: 12, color: colors.muted, textDecorationLine: 'underline' },
  starters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, paddingBottom: 8 },
  starter: { backgroundColor: colors.greenSoft, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8 },
  starterText: { color: colors.green, fontWeight: '600', fontSize: 14 },
  disclaimer: { fontSize: 12, color: colors.muted, textAlign: 'center', paddingHorizontal: 16, paddingBottom: 6 },
  bar: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: '#fff' },
  input: { flex: 1, minHeight: 46, maxHeight: 110, backgroundColor: colors.paper, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: colors.ink },
  sendBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center' },
});
