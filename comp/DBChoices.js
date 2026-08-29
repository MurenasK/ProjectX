// DBChoices.js
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  TouchableOpacity,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { styles } from './styles';

export default function DBChoices({ navigation }) {
  const [participants, setParticipants] = useState([]);

  useEffect(() => {
    const loadParticipants = async () => {
      try {
        const saved = await AsyncStorage.getItem('PARTICIPANTS');
        if (!saved) return;
        setParticipants(JSON.parse(saved));
      } catch (err) {
        console.error('Failed to load participants:', err);
      }
    };

    loadParticipants();
  }, []);

  const handleNavigation = (screen) => {
    navigation.navigate(screen);
  };

  const validateIP = (ip) => {
    const ipParts = ip.split('.');
    return (
      ipParts.length === 4 &&
      ipParts.every(
        (part) => !isNaN(part) && Number(part) >= 0 && Number(part) <= 255
      )
    );
  };

  const handlePassData = async () => {
    
    // try {
    //   const serverAddr = '127.0.0.0';
    //   if (!validateIP(serverAddr)) {
    //     Alert.alert('Neprisijungėte');
    //     return;
    //   }

    //   const filteredParticipants = participants
    //     .filter((p) => p.STARTED === 'checked')
    //     .map((p) => ({ [p.NUMBER]: `+${p.NOTES || ''}` }));

    //   const startInfo = { start_info: Object.assign({}, ...filteredParticipants) };

    //   const response = await fetch(
    //     `http://${serverAddr}:8001/api/start_app_upload`,
    //     {
    //       method: 'POST',
    //       headers: { 'Content-Type': 'application/json' },
    //       body: JSON.stringify(startInfo),
    //     }
    //   );

    //   if (!response.ok) {
    //     throw new Error(`Failed to send data: ${response.status}`);
    //   }

    //   console.log('Data sent successfully:', await response.json());
    // } catch (error) {
    //   console.error('Error sending data:', error);
    //   Alert.alert('Klaida', 'Nepavyko išsiųsti duomenų');
    // }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        style={{ position: 'absolute', top: 60, right: 40, zIndex: 10 }}
      >
        <Ionicons name="close" size={32} color="black" />
      </TouchableOpacity>

      <Pressable
        style={styles.button}
        onPress={() => handleNavigation('Filtras Dalyviams')}
      >
        <Text style={styles.text}>Starto Protokolai Dalyviams</Text>
      </Pressable>

      <Pressable
        style={styles.button}
        onPress={() => handleNavigation('Filtras')}
      >
        <Text style={styles.text}>Starto Protokolai Organizatoriams</Text>
      </Pressable>

      <Pressable
        style={styles.button}
        onPress={() => handleNavigation('ClockInput')}
      >
        <Text style={styles.text}>Starto Laikrodis</Text>
      </Pressable>

      {/* <Pressable style={styles.button} onPress={handlePassData}>
        <Text style={styles.text}>Išsiųsti duomenis</Text>
      </Pressable> */}
    </View>
  );
}
