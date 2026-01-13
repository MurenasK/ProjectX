// FilterScreen.js
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { FilterStyles, MainStyles } from './styles';

export default function FilterScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [participants, setParticipants] = useState([]);
  const [selectedGroups, setSelectedGroups] = useState([]);
  const [allGroups, setAllGroups] = useState([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const saved = await AsyncStorage.getItem('PARTICIPANTS');
        if (!saved) return;

        const parsed = JSON.parse(saved);
        setParticipants(parsed);
        setAllGroups(Array.from(new Set(parsed.map((p) => p.CLASS))));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const toggleSelectAll = () => {
    if (selectedGroups.length === allGroups.length) {
      setSelectedGroups([]);
    } else {
      setSelectedGroups(allGroups);
    }
  };

  const handleConfirmFilter = () => {
    const filteredParticipants = participants.filter((p) =>
      selectedGroups.includes(p.CLASS)
    );

    setSelectedGroups([]);

    navigation.navigate('Offsetas', { filteredParticipants });
  };

  if (loading) {
    return (
      <View style={FilterStyles.loadingContainer}>
        <ActivityIndicator size="large" color="#4CAF50" />
        <Text>Kraunama...</Text>
      </View>
    );
  }

  return (
    <View style={FilterStyles.container}>
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        style={{ position: 'absolute', top: 60, right: 20, zIndex: 10 }}
      >
        <Ionicons name="close" size={32} color="black" />
      </TouchableOpacity>
      <View style={FilterStyles.modalContainer}>
        <ScrollView contentContainerStyle={FilterStyles.scrollContent}>
          <View style={FilterStyles.checkboxRow}>
            <Text style={FilterStyles.checkboxLabel}>Pasirinkti visus</Text>
            <TouchableOpacity
              style={FilterStyles.checkboxContainer}
              onPress={toggleSelectAll}
            >
              <View
                style={[
                  FilterStyles.checkbox,
                  selectedGroups.length === allGroups.length
                    ? FilterStyles.checked
                    : FilterStyles.unchecked,
                ]}
              />
            </TouchableOpacity>
          </View>

          {Array.from(new Set(participants.map((p) => p.CLASS))).map(
            (group) => (
              <View key={group} style={FilterStyles.checkboxRow}>
                <Text style={FilterStyles.checkboxLabel}>{group}</Text>
                <TouchableOpacity
                  style={FilterStyles.checkboxContainer}
                  onPress={() => {
                    setSelectedGroups((prev) =>
                      prev.includes(group)
                        ? prev.filter((g) => g !== group)
                        : [...prev, group]
                    );
                  }}
                >
                  <View
                    style={[
                      FilterStyles.checkbox,
                      selectedGroups.includes(group)
                        ? FilterStyles.checked
                        : FilterStyles.unchecked,
                    ]}
                  />
                </TouchableOpacity>
              </View>
            )
          )}
        </ScrollView>

        <View style={FilterStyles.confirmButtonContainer}>
          <TouchableOpacity
            style={FilterStyles.confirmButton}
            onPress={handleConfirmFilter}
          >
            <Text style={MainStyles.confirmButtonText}>Tęsti</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
