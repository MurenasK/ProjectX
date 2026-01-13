// participantsStorage.js  (Expo SDK 53+ FIXED)
import * as FileSystem from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';

const FILE_URI = FileSystem.documentDirectory + 'content.json';

export async function loadParticipants() {
  try {
    const fileInfo = await FileSystem.getInfoAsync(FILE_URI);

    if (fileInfo.exists) {
      const content = await FileSystem.readAsStringAsync(FILE_URI);
      const json = JSON.parse(content);
      return json.PARTICIPANTS || [];
    }

    const saved = await AsyncStorage.getItem('PARTICIPANTS');
    if (saved) return JSON.parse(saved);

    return [];
  } catch (err) {
    console.error('Error loading participants:', err);
    return [];
  }
}

export async function saveParticipants(updatedParticipants) {
  try {
    const json = { PARTICIPANTS: updatedParticipants };
    await FileSystem.writeAsStringAsync(FILE_URI, JSON.stringify(json));
  } catch (err) {
    console.error('Error saving participants:', err);
  }
}
