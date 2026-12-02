<<<<<<< HEAD
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import * as Location from 'expo-location';
import * as SMS from 'expo-sms';
import NetInfo from '@react-native-community/netinfo';
import { useAuth } from '../AuthContext';
import { api } from '../api';
import { INFIRMARY_NUMBER } from '../config';
import { CATEGORIES, PATIENT_STATUSES, SEXES } from '../data/options';
import { colors } from '../theme';

function Field({ label, children }) {
  return <View style={{ marginBottom: 14 }}><Text style={s.label}>{label}</Text>{children}</View>;
}
function Dropdown({ value, onChange, items }) {
  return (
    <View style={s.pickerBox}>
      <Picker selectedValue={value} onValueChange={onChange}>
        {items.map((i) => <Picker.Item key={i.value} label={i.label} value={i.value} />)}
      </Picker>
    </View>
  );
}

export default function SosFormScreen({ route, navigation }) {
  const forSelf = route.params.forSelf;
  const { token } = useAuth();
=======
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Keyboard, KeyboardAvoidingView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useHeaderHeight } from '@react-navigation/elements';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import * as SMS from 'expo-sms';
import NetInfo from '@react-native-community/netinfo';
import { useDevice } from '../DeviceContext';
import { api } from '../api';
import { INFIRMARY_NUMBER } from '../config';
import { CATEGORIES, CATEGORY_ICONS, CRITICAL_STATUSES, PATIENT_STATUSES, SEXES } from '../data/options';
import { Button, Chip, Input, SectionLabel } from '../components/ui';
import { colors, radius } from '../theme';

// Same rule the server uses: digits, spaces, dashes, brackets, optional leading +
const PHONE_OK = /^\+?[\d\s\-()]{7,20}$/;
// "|" separates the fields of the offline SMS, so it must not appear inside typed text
const smsSafe = (t) => (t || '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim();

export default function SosFormScreen({ route, navigation }) {
  const forSelf = route.params.forSelf;
  const { deviceId, profile, saveProfile } = useDevice();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const scrollRef = useRef(null);
  const phoneRef = useRef(null);

  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [patientName, setPatientName] = useState('');
>>>>>>> de5fbad46b26948e645a1e42cdef845697720ae9
  const [category, setCategory] = useState('MEDICAL_EMERGENCY');
  const [patientStatus, setPatientStatus] = useState('CONSCIOUS_BREATHING');
  const [sex, setSex] = useState('UNKNOWN');
  const [age, setAge] = useState('');
  const [nature, setNature] = useState('');
  const [place, setPlace] = useState('');
  const [coords, setCoords] = useState(null);
  const [locMsg, setLocMsg] = useState('Finding your location...');
<<<<<<< HEAD
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return setLocMsg('Location is off. Describe where you are below.');
      try {
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy });
        setLocMsg('Location found');
      } catch {
        setLocMsg('Could not get GPS. Describe where you are below.');
      }
    })();
  }, []);

  async function send() {
    if (!coords && !place.trim()) return Alert.alert('Add a location', 'Turn on location or describe where you are.');
    setBusy(true);
    const patient = { sex, age: Number(age) || undefined };
=======
  const [errors, setErrors] = useState({});
  const [keyboardUp, setKeyboardUp] = useState(false);
  const [busy, setBusy] = useState(false);

  // Fields were jumping around / hiding behind the keyboard, so track it to lay out the Send bar properly
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardUp(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardUp(false));
    return () => { show.remove(); hide.remove(); };
  }, []);

  const findLocation = useCallback(async () => {
    setCoords(null);
    setLocMsg('Finding your location...');
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return setLocMsg('Location is off. Describe where you are below.');
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy });
      setLocMsg('Location found');
    } catch {
      setLocMsg('Could not get GPS. Describe where you are below.');
    }
  }, []);
  useEffect(() => { findLocation(); }, [findLocation]);

  function validate() {
    const e = {};
    if (!name.trim()) e.name = 'Enter your name so responders know who to look for.';
    if (!PHONE_OK.test(phone.trim())) e.phone = 'Enter a mobile number the infirmary can call, e.g. 0917 123 4567.';
    if (!coords && !place.trim()) e.place = 'Turn on location or describe where you are.';
    return e;
  }

  async function send() {
    if (busy) return;
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      Keyboard.dismiss();
      if (e.name || e.phone) scrollRef.current?.scrollTo({ y: 0, animated: true });
      else scrollRef.current?.scrollToEnd({ animated: true });
      return;
    }

    setBusy(true);
    const contact = { name: name.trim(), phone: phone.trim() };
    saveProfile(contact); // remembered on this phone, so next time the form is already filled
    const patient = { name: forSelf ? undefined : patientName.trim() || undefined, sex, age: Number(age) || undefined };
>>>>>>> de5fbad46b26948e645a1e42cdef845697720ae9
    const net = await NetInfo.fetch();
    const online = net.isConnected && net.isInternetReachable !== false;
    try {
      if (!online) throw Object.assign(new Error('offline'), { offline: true });
<<<<<<< HEAD
      if (!coords) throw new Error('GPS is needed to send online. Move outside or use SMS.');
      const incident = await api('/incidents', {
        method: 'POST', token,
        body: { forSelf, patient, nature, category, patientStatus, location: { ...coords, description: place } },
      });
      navigation.replace('Tips', { category, incidentId: incident._id, via: 'app' });
    } catch (e) {
      if (!e.offline) { setBusy(false); return Alert.alert('Could not send alert', e.message); }
      // Offline fallback: pre-filled SMS to the infirmary
      const body = ['SOS', category, patientStatus, sex, age || '', coords ? `${coords.lat.toFixed(5)},${coords.lng.toFixed(5)}` : '', place || nature].join('|');
      if (!(await SMS.isAvailableAsync())) { setBusy(false); return Alert.alert('No connection', `Call the infirmary at ${INFIRMARY_NUMBER}.`); }
      await SMS.sendSMSAsync([INFIRMARY_NUMBER], body);
=======
      const incident = await api('/incidents', {
        method: 'POST', deviceId,
        body: { forSelf, reporter: contact, patient, nature, category, patientStatus, location: { ...(coords || {}), description: place.trim() } },
      });
      navigation.replace('Tips', { category, incidentId: incident._id, via: 'app' });
    } catch (err) {
      if (!err.offline) { setBusy(false); return Alert.alert('Could not send alert', err.message); }
      // Offline fallback: pre-filled SMS to the infirmary
      const note = [smsSafe(contact.name), smsSafe(place || nature)].filter(Boolean).join(': ');
      const body = ['SOS', category, patientStatus, sex, age || '', coords ? `${coords.lat.toFixed(5)},${coords.lng.toFixed(5)}` : '', note].join('|');
      if (!(await SMS.isAvailableAsync())) { setBusy(false); return Alert.alert('No connection', `Call the infirmary at ${INFIRMARY_NUMBER}.`); }
      const { result } = await SMS.sendSMSAsync([INFIRMARY_NUMBER], body);
      if (result === 'cancelled') { setBusy(false); return Alert.alert('Text not sent', 'Your alert has not reached the infirmary yet. Tap Send SOS to try again.'); }
>>>>>>> de5fbad46b26948e645a1e42cdef845697720ae9
      navigation.replace('Tips', { category, via: 'sms' });
    }
  }

<<<<<<< HEAD
  return (
    <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      <Text style={s.head}>{forSelf ? 'You are the patient' : 'You are reporting for someone else'}</Text>
      <Field label="Alert category"><Dropdown value={category} onChange={setCategory} items={CATEGORIES} /></Field>
      <Field label="Patient status"><Dropdown value={patientStatus} onChange={setPatientStatus} items={PATIENT_STATUSES} /></Field>
      <Field label="Patient sex"><Dropdown value={sex} onChange={setSex} items={SEXES} /></Field>
      <Field label="Patient age"><TextInput style={s.input} keyboardType="number-pad" value={age} onChangeText={setAge} placeholder="e.g. 19" maxLength={3} /></Field>
      <Field label="Nature of the accident or problem"><TextInput style={[s.input, { height: 80 }]} multiline value={nature} onChangeText={setNature} placeholder="e.g. Fell from the stairs, hit head" /></Field>
      <Field label={`Where are you? (${locMsg})`}><TextInput style={s.input} value={place} onChangeText={setPlace} placeholder="e.g. Gym entrance, 2nd floor hallway" /></Field>
      <TouchableOpacity style={s.send} onPress={send} disabled={busy} accessibilityRole="button">
        {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.sendText}>Send SOS</Text>}
      </TouchableOpacity>
      <Text style={s.hint}>No internet? The app will open a text message to the infirmary instead.</Text>
    </ScrollView>
=======
  const locState = coords ? 'ok' : locMsg.startsWith('Finding') ? 'wait' : 'off';

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.paper }} behavior="padding" keyboardVerticalOffset={headerHeight}>
      <ScrollView ref={scrollRef} contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <View style={s.who}>
          <Ionicons name={forSelf ? 'person' : 'people'} size={18} color={colors.goldInk} />
          <Text style={s.whoText}>{forSelf ? 'You are the patient' : 'You are reporting for someone else'}</Text>
        </View>

        <SectionLabel hint="Saved on this phone, so you only type it once">Your contact details</SectionLabel>
        <Input
          icon="person-outline" label="Your name" placeholder="Full name" value={name} onChangeText={(v) => { setName(v); setErrors((x) => ({ ...x, name: undefined })); }}
          autoComplete="name" textContentType="name" returnKeyType="next" error={errors.name}
          onSubmitEditing={() => phoneRef.current?.focus()} blurOnSubmit={false}
        />
        <Input
          inputRef={phoneRef} icon="call-outline" label="Your mobile number" placeholder="0917 123 4567" value={phone} onChangeText={(v) => { setPhone(v); setErrors((x) => ({ ...x, phone: undefined })); }}
          keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" maxLength={20} error={errors.phone}
        />

        <SectionLabel hint="Pick the closest match">What happened?</SectionLabel>
        <View style={s.grid}>
          {CATEGORIES.map((c) => {
            const on = category === c.value;
            return (
              <TouchableOpacity key={c.value} onPress={() => setCategory(c.value)} activeOpacity={0.8}
                accessibilityRole="radio" accessibilityState={{ selected: on }} style={[s.tile, on && s.tileOn]}>
                <View style={[s.tileIcon, on && s.tileIconOn]}>
                  <Ionicons name={CATEGORY_ICONS[c.value]} size={20} color={on ? '#fff' : colors.green} />
                </View>
                <Text style={[s.tileText, on && { color: colors.green }]}>{c.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <SectionLabel hint="How is the patient right now?">Patient condition</SectionLabel>
        <View style={s.chips}>
          {PATIENT_STATUSES.map((o) => (
            <Chip key={o.value} label={o.label} selected={patientStatus === o.value}
              critical={CRITICAL_STATUSES.includes(o.value)} onPress={() => setPatientStatus(o.value)} />
          ))}
        </View>

        <SectionLabel hint="Optional, but it helps responders prepare">Patient details</SectionLabel>
        {!forSelf && (
          <Input icon="person-outline" placeholder="Patient name, if you know it" value={patientName} onChangeText={setPatientName} autoCapitalize="words" maxLength={80} />
        )}
        <View style={s.seg}>
          {SEXES.map((o) => {
            const on = sex === o.value;
            return (
              <TouchableOpacity key={o.value} onPress={() => setSex(o.value)} accessibilityRole="radio" accessibilityState={{ selected: on }}
                style={[s.segBtn, on && s.segBtnOn]}>
                <Text style={[s.segText, on && { color: '#fff' }]}>{o.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <Input icon="calendar-outline" keyboardType="number-pad" value={age} onChangeText={(v) => setAge(v.replace(/[^0-9]/g, ''))} placeholder="Age (e.g. 19)" maxLength={3} />
        <Input icon="create-outline" multiline value={nature} onChangeText={setNature} placeholder="What happened? e.g. Fell from the stairs, hit head" maxLength={500} />

        <SectionLabel hint="Responders will use your pin and this description">Where are you?</SectionLabel>
        <View style={[s.loc, locState === 'ok' && s.locOk, locState === 'off' && s.locOff]}>
          {locState === 'wait'
            ? <ActivityIndicator color={colors.green} />
            : <Ionicons name={locState === 'ok' ? 'location' : 'location-outline'} size={24} color={locState === 'ok' ? colors.green : colors.goldInk} />}
          <View style={{ flex: 1 }}>
            <Text style={s.locTitle}>{locState === 'ok' ? 'GPS location pinned' : locState === 'wait' ? 'Finding your location' : 'Location unavailable'}</Text>
            <Text style={s.locSub}>
              {locState === 'ok' ? `Accurate to about ${Math.round(coords.accuracy || 0)} m` : locState === 'wait' ? 'This can take a few seconds' : locMsg}
            </Text>
            {locState === 'off' && (
              <TouchableOpacity onPress={findLocation} style={s.retry} accessibilityRole="button" hitSlop={8}>
                <Text style={s.retryText}>Try again</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
        <Input icon="navigate-outline" value={place} onChangeText={(v) => { setPlace(v); setErrors((x) => ({ ...x, place: undefined })); }} placeholder="Room or landmark, e.g. Gym entrance, 2nd floor" maxLength={200} error={errors.place} />
      </ScrollView>

      <View style={[s.bar, { paddingBottom: keyboardUp ? 12 : insets.bottom + 12 }]}>
        <Button title="Send SOS" icon="alert-circle" variant="danger" onPress={send} busy={busy} />
        {!keyboardUp && <Text style={s.hint}>No internet? We will open a text message to the infirmary instead.</Text>}
      </View>
    </KeyboardAvoidingView>
>>>>>>> de5fbad46b26948e645a1e42cdef845697720ae9
  );
}

const s = StyleSheet.create({
<<<<<<< HEAD
  wrap: { padding: 18, backgroundColor: colors.paper },
  head: { fontSize: 18, fontWeight: '700', color: colors.ink, marginBottom: 16 },
  label: { color: colors.muted, marginBottom: 4 },
  input: { backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line, borderRadius: 8, padding: 12, fontSize: 16, textAlignVertical: 'top' },
  pickerBox: { backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line, borderRadius: 8 },
  send: { backgroundColor: colors.alert, padding: 18, borderRadius: 10, alignItems: 'center', marginTop: 6 },
  sendText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  hint: { color: colors.muted, textAlign: 'center', marginTop: 12 },
=======
  wrap: { padding: 20, paddingBottom: 40 },
  who: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.goldSoft, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 14 },
  whoText: { color: colors.goldInk, fontWeight: '700', fontSize: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { flexBasis: '48%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderWidth: 1.5, borderColor: colors.line, borderRadius: radius.md, padding: 12, minHeight: 60 },
  tileOn: { borderColor: colors.green, backgroundColor: colors.greenSoft },
  tileIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.greenSoft, alignItems: 'center', justifyContent: 'center' },
  tileIconOn: { backgroundColor: colors.green },
  tileText: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  seg: { flexDirection: 'row', backgroundColor: '#E8EEE8', borderRadius: radius.md, padding: 4, marginBottom: 12 },
  segBtn: { flex: 1, paddingVertical: 11, borderRadius: radius.sm, alignItems: 'center' },
  segBtnOn: { backgroundColor: colors.green },
  segText: { fontSize: 14, fontWeight: '700', color: colors.ink },
  loc: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: radius.md, padding: 14, marginBottom: 12, borderWidth: 1.5, borderColor: colors.line },
  locOk: { backgroundColor: colors.greenSoft, borderColor: colors.mint },
  locOff: { backgroundColor: colors.goldSoft, borderColor: colors.gold },
  locTitle: { fontSize: 15, fontWeight: '800', color: colors.ink },
  locSub: { fontSize: 13, color: colors.muted, marginTop: 2 },
  bar: { backgroundColor: '#fff', paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.line },
  hint: { color: colors.muted, textAlign: 'center', fontSize: 12, marginTop: 8 },
  retry: { alignSelf: 'flex-start', marginTop: 6, paddingVertical: 4 },
  retryText: { color: colors.green, fontWeight: '800', fontSize: 14 },
  locError: { color: colors.alertDark, fontSize: 13, fontWeight: '600', marginTop: -4, marginBottom: 8, marginLeft: 4 },
>>>>>>> de5fbad46b26948e645a1e42cdef845697720ae9
});
