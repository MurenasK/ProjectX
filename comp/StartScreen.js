// StartScreen.js
import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import DBSportLogo from '../assets/DBSportLogo';
import { StartStyles } from './styles';

export default function StartScreen({ navigation }) {
  const handlePressDB = () => navigation.navigate('Informacijos Įvestis');

  return (
    <View style={StartStyles.container}>
      <DBSportLogo style={StartStyles.logo} />
      <TouchableOpacity style={StartStyles.button} onPress={handlePressDB}>
        <Text style={StartStyles.buttonText}>Duomenų įvestis</Text>
      </TouchableOpacity>
      <Text style={StartStyles.infoText}>
        Programos Versija: 1.0.0 {'\n'}
      </Text>
    </View>
  );
}
 