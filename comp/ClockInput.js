// ClockInput.js
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ClockStyles } from './styles';

export default function ClockInput({ navigation }) {
  const [offsetMinutes, setOffsetMinutes] = useState('');
  const [mode, setMode] = useState('clock');
  const [showParticipants, setShowParticipants] = useState(true);

  const handlePress = (e) => {
    e.preventDefault();
    try {
      const offset = parseInt(offsetMinutes) || 0;
      navigation.navigate('Clock', { offset, mode, showParticipants });
    } catch (error) {
      console.error("Something ain't right", error);
      console.log('Offset value:', offsetMinutes);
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

        <Text style={ClockStyles.inputText}>Pasirinkite laikrodžio tipą</Text>
        <View style={ClockStyles.modeSelector}>
          <TouchableOpacity
            style={[
              ClockStyles.modeButton,
              mode === 'clock' && ClockStyles.activeModeButton,
            ]}
            onPress={() => setMode('clock')}
          >
            <Text style={ClockStyles.modeText}>Einantis Laikrodis</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              ClockStyles.modeButton,
              mode === 'timer' && ClockStyles.activeModeButton,
            ]}
            onPress={() => setMode('timer')}
          >
            <Text style={ClockStyles.modeText}>Stovintis Laikrodis</Text>
          </TouchableOpacity>
        </View>

        <View style={{ marginVertical: 20, alignItems: 'center' }}>
          <Text style={{ fontSize: 30, marginBottom: 8 }}>
            Rodyti dalyvius
          </Text>
          <TouchableOpacity
            onPress={() => setShowParticipants((prev) => !prev)}
            style={{
              backgroundColor: showParticipants ? '#4caf50' : '#ccc',
              paddingHorizontal: 20,
              paddingVertical: 10,
              borderRadius: 8,
            }}
          >
            <Text style={{ color: 'white', fontSize: 20 }}>
              {showParticipants ? 'Taip' : 'Ne'}
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={ClockStyles.button} onPress={handlePress}>
          <Text style={ClockStyles.buttonText}>Tęsti</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
