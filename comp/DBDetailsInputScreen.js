// DBDetailsInputScreen.js
import React, { useState } from 'react';
import {
  View,
  TextInput,
  Text,
  Pressable,
  TouchableOpacity,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import DBSportLogo from '../assets/DBSportLogo.js';
import { styles, StartStyles } from './styles';

export default function DBDetailsInputScreen({ navigation }) {
  const [www_id, setwww_id] = useState('');
  const [day, setDay] = useState('');

  const handlePress = async () => {
    if (!www_id || !day) {
      Alert.alert('Neteisinga įvestis');
      return;
    }

    try {
      const response = await fetch(
        `https://dbsportas.lt/ajaxvarz.php?action=si&varz=${www_id}&diena=${day}`
      );

      const data = await response.json();

      console.log("Veikia");

      await AsyncStorage.setItem('DAY', String(data.DAY));
      await AsyncStorage.setItem('START', String(data.START));
      await AsyncStorage.setItem('TITLE', String(data.TITLE));
      await AsyncStorage.setItem('WWW_ID', String(data.WWW_ID));
      await AsyncStorage.setItem('raktas', String(data.raktas));
      console.log("Raktas issaugotas:", data.raktas);

      const participants = data.PARTICIPANTS || [];
      await AsyncStorage.setItem('PARTICIPANTS', JSON.stringify(participants));
      await AsyncStorage.setItem('COUNT', String(participants.length));

      navigation.navigate('Pasirinkimai');
    } catch (err) {
      console.error(err);
      Alert.alert('Klaida', 'Nepavyko parsisiųsti duomenų', err);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        style={{ position: 'absolute', top: 10, right: 20, zIndex: 10 }}
      >
        <Ionicons name="close" size={32} color="black" />
      </TouchableOpacity>
      <DBSportLogo style={StartStyles.image} />
      <TextInput
        value={www_id}
        onChangeText={setwww_id}
        placeholder="Įveskite ID"
        style={[styles.input, StartStyles.spec]}
      />
      <TextInput
        value={day}
        onChangeText={setDay}
        placeholder="Įveskite dieną"
        style={styles.inputNum}
      />
      <Pressable style={styles.button} onPress={handlePress}>
        <Text style={styles.text}>Aktyvuoti</Text>
      </Pressable>
    </View>
  );
}
