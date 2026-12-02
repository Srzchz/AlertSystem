<<<<<<< HEAD
// Use your computer's LAN IP, not localhost: the phone cannot reach "localhost" on your computer.
export const API_URL = 'http://192.168.1.48:4000';
=======
import { Platform } from 'react-native';

// Browser: use the address the page was opened from. Phone app: your laptop's IPv4 (run ipconfig).
const host = Platform.OS === 'web' ? window.location.hostname : '192.168.18.183'; // change to your IPv4

export const API_URL = `http://${host}:4000`;
>>>>>>> de5fbad46b26948e645a1e42cdef845697720ae9

// Number the offline SMS fallback is sent to (your SMS gateway / infirmary hotline).
export const INFIRMARY_NUMBER = '+639000000000';
