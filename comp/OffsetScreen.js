// OffsetScreen.js
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ClockStyles } from './styles';

export default function OffsetScreen({ navigation, route }) {
  const [offsetMinutes, setOffsetMinutes] = useState('');
  const { filteredParticipants } = route.params;

  const handlePress = (e) => {
    e.preventDefault();
    try {
      const offset = parseInt(offsetMinutes) || 0;
      navigation.navigate('Pagrindinis', { offsetMinutes: offset, filteredParticipants });
    } catch (error) {
      console.error("Something ain't right", error);
    }
  };

  return (
    <View style={ClockStyles.container}>
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        style={{ position: 'absolute', top: 60, right: 40, zIndex: 10 }}
      >
        <Ionicons name="close" size={32} color="black" />
      </TouchableOpacity>
      <View style={ClockStyles.inputContainer}>
        <Text style={ClockStyles.inputText}>Atsilikimas minutėmis</Text>
        <TextInput
          style={ClockStyles.inputBox}
          value={offsetMinutes}
          onChangeText={setOffsetMinutes}
          placeholder=""
          placeholderTextColor="#9E9E9E"
          keyboardType="numeric"
        />
        <TouchableOpacity style={ClockStyles.button} onPress={handlePress}>
          <Text style={ClockStyles.buttonText}>Tęsti</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
