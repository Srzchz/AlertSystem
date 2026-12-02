import React, { useRef, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadow } from '../theme';

export function Button({ title, onPress, busy, disabled, variant = 'primary', icon, style }) {
  const bg = variant === 'danger' ? colors.alert : variant === 'gold' ? colors.gold : variant === 'outline' ? '#fff' : colors.green;
  const fg = variant === 'gold' ? colors.ink : variant === 'outline' ? colors.green : '#fff';
  return (
    <TouchableOpacity
      activeOpacity={0.85} onPress={onPress} disabled={busy || disabled} accessibilityRole="button"
      style={[ui.btn, { backgroundColor: bg, opacity: disabled ? 0.5 : 1 }, variant === 'outline' && ui.btnOutline, variant === 'danger' && ui.btnDanger, style]}
    >
      {busy ? <ActivityIndicator color={fg} /> : (
        <>
          {!!icon && <Ionicons name={icon} size={20} color={fg} style={{ marginRight: 8 }} />}
          <Text style={[ui.btnText, { color: fg }]}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

// Android was moving focus from the tapped field on to the next ones by itself (name -> phone -> ... -> last field),
// so nobody could type. Remember which field the person actually touched and hand focus back if another one grabs it.
const touched = { input: null, bounces: 0 };

// Text field. Takes a label and an error message, and an `inputRef` so forms can jump to the next field.
export function Input({ icon, secure, multiline, style, label, error, inputRef, onFocus, onBlur, ...rest }) {
  const [focus, setFocus] = useState(false);
  const [show, setShow] = useState(false);
  const localRef = useRef(null);
  const setRefs = (node) => {
    localRef.current = node;
    if (typeof inputRef === 'function') inputRef(node);
    else if (inputRef) inputRef.current = node;
  };
  return (
    <View style={[ui.group, style]}>
      {!!label && <Text style={ui.label}>{label}</Text>}
      <View onTouchStart={() => { touched.input = localRef.current; touched.bounces = 0; }} style={[ui.field, focus && ui.fieldFocus, !!error && ui.fieldError, multiline && { alignItems: 'flex-start', minHeight: 92 }]}>
        {!!icon && <Ionicons name={icon} size={20} color={error ? colors.alertDark : focus ? colors.green : colors.muted} style={multiline && { marginTop: 14 }} />}
        <TextInput
          ref={setRefs}
          accessibilityLabel={label || rest.placeholder}
          placeholderTextColor="#8A998D"
          {...rest}
          multiline={multiline}
          scrollEnabled={multiline ? false : undefined}
          secureTextEntry={secure && !show}
          style={[ui.input, multiline && { textAlignVertical: 'top', minHeight: 70 }]}
          onFocus={(e) => {
            const want = touched.input;
            if (Platform.OS === 'android' && want && want !== localRef.current && touched.bounces < 3) {
              touched.bounces += 1;
              want.focus(); // not the field the person tapped: give focus back
              return;
            }
            setFocus(true); onFocus?.(e);
          }}
          onBlur={(e) => { setFocus(false); onBlur?.(e); }}
        />
        {secure && (
          <TouchableOpacity onPress={() => setShow(!show)} hitSlop={12} style={ui.eye} accessibilityRole="button" accessibilityLabel={show ? 'Hide password' : 'Show password'}>
            <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
          </TouchableOpacity>
        )}
      </View>
      {!!error && <Text style={ui.error} accessibilityRole="alert">{error}</Text>}
    </View>
  );
}

export function SectionLabel({ children, hint }) {
  return (
    <View style={{ marginTop: 22, marginBottom: 10 }}>
      <Text style={ui.section}>{children}</Text>
      {!!hint && <Text style={ui.hint}>{hint}</Text>}
    </View>
  );
}

export function Chip({ label, selected, onPress, critical }) {
  const on = selected;
  const bg = on ? (critical ? colors.alert : colors.green) : '#fff';
  const border = on ? bg : critical ? '#F0B8BE' : colors.line;
  return (
    <TouchableOpacity
      onPress={onPress} activeOpacity={0.8} accessibilityRole="radio" accessibilityState={{ selected: !!on }}
      style={[ui.chip, { backgroundColor: bg, borderColor: border }]}
    >
      {on && <Ionicons name="checkmark" size={16} color="#fff" style={{ marginRight: 4 }} />}
      <Text style={[ui.chipText, { color: on ? '#fff' : critical ? colors.alertDark : colors.ink }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const ui = StyleSheet.create({
  btn: { minHeight: 56, borderRadius: radius.md, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  btnOutline: { borderWidth: 1.5, borderColor: colors.green },
  btnDanger: { shadowColor: colors.alert, shadowOpacity: 0.35, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
  btnText: { fontSize: 17, fontWeight: '700' },
  group: { marginBottom: 12 },
  label: { fontSize: 14, fontWeight: '700', color: colors.ink, marginBottom: 6 },
  field: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderWidth: 1.5, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: 14, minHeight: 54 },
  fieldError: { borderColor: colors.alert, backgroundColor: colors.alertSoft },
  eye: { padding: 4 },
  error: { color: colors.alertDark, fontSize: 13, fontWeight: '600', marginTop: 6, marginLeft: 4 },
  fieldFocus: { borderColor: colors.green, ...shadow, shadowOpacity: 0.08 },
  input: { flex: 1, fontSize: 16, color: colors.ink, paddingVertical: 12, ...Platform.select({ web: { outlineStyle: 'none' } }) },
  section: { fontSize: 13, fontWeight: '800', letterSpacing: 0.8, textTransform: 'uppercase', color: colors.green },
  hint: { fontSize: 13, color: colors.muted, marginTop: 2 },
  chip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, minHeight: 44, borderRadius: 22, borderWidth: 1.5 },
  chipText: { fontSize: 15, fontWeight: '600' },
});