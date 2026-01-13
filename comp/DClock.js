// DClock.js
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import * as FileSystem from 'expo-file-system';
import { Audio } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { ClockStylesON } from './styles';

export default function DClock({ route, navigation }) {
  const { offset, mode, showParticipants } = route.params;
  const [currentTime, setCurrentTime] = useState(new Date());
  const [participants, setParticipants] = useState([]);
  const [sound, setSound] = useState(null);
  const [garsas, setGarsas] = useState(null);

  const getFontSize = () => {
    const total = upcomingParticipants.length;
    if (total <= 2) return 44;
    if (total <= 4) return 38;
    if (total <= 6) return 34;
    return 30;
  };

  useEffect(() => {
    const loadSounds = async () => {
      try {
        const { sound: beepSound } = await Audio.Sound.createAsync(
          require('../assets/beep.mp3')
        );
        setSound(beepSound);

        const { sound: longBeepSound } = await Audio.Sound.createAsync(
          require('../assets/longbeep.mp3')
        );
        setGarsas(longBeepSound);
      } catch (error) {
        console.error('Error loading sounds:', error);
      }
    };

    loadSounds();

    return () => {
      sound?.unloadAsync();
      garsas?.unloadAsync();
    };
  }, []);

  useEffect(() => {
    if (sound && garsas) {
      const interval = setInterval(() => {
        const now = new Date();
        now.setMinutes(now.getMinutes() + offset);
        setCurrentTime(now);

        if (now.getSeconds() === 0) playLongBeep();
        else if (now.getSeconds() >= 55 && now.getSeconds() <= 59)
          playShortBeep();
        else if (now.getSeconds() === 50) playDoubleBeep();
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [offset, sound, garsas]);

  const playLongBeep = async () => {
    try {
      if (garsas) {
        await garsas.playAsync();
        setTimeout(() => garsas.stopAsync(), 800);
      }
    } catch (error) {
      console.error('Error playing long beep:', error);
    }
  };

  const playDoubleBeep = async () => {
    try {
      if (sound) {
        await sound.replayAsync();
        setTimeout(() => sound.replayAsync(), 300);
      }
    } catch (error) {
      console.error('Error playing double beep:', error);
    }
  };

  const playShortBeep = async () => {
    try {
      if (sound) await sound.replayAsync();
    } catch (error) {
      console.error('Error playing short beep:', error);
    }
  };

  useEffect(() => {
    if (!showParticipants) return;

    const fetchData = async () => {
      const fileUri = `${FileSystem.documentDirectory}content.json`;
      try {
        const fileInfo = await FileSystem.getInfoAsync(fileUri);
        if (!fileInfo.exists)
          throw new Error('File content.json does not exist.');

        const fileContent = await FileSystem.readAsStringAsync(fileUri);
        const jsonData = JSON.parse(fileContent);
        setParticipants(jsonData.PARTICIPANTS || []);
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };

    fetchData();
  }, [showParticipants]);

  const convertSecondsToTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return { hours, minutes };
  };

  const isTimeMatching = (participantTime, currentTimeObj) => {
    let hours, minutes;
    if (mode === 'clock') {
      ({ hours, minutes } = convertSecondsToTime(participantTime - 60));
    } else {
      ({ hours, minutes } = convertSecondsToTime(participantTime));
    }
    return (
      hours === currentTimeObj.getHours() &&
      minutes === currentTimeObj.getMinutes()
    );
  };

  const upcomingParticipants = useMemo(
    () =>
      participants.filter((participant) =>
        isTimeMatching(participant.START, currentTime)
      ),
    [participants, currentTime]
  );

  const getItemWidth = () => {
    const total = upcomingParticipants.length;
    if (total <= 4) return '48%';
    if (total <= 6) return '31%';
    return '23%';
  };

  return (
    <View style={ClockStylesON.container}>
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        style={ClockStylesON.closeButton}
      >
        <Ionicons name="close" size={32} color="#388e3c" />
      </TouchableOpacity>

      <View style={ClockStylesON.timeBox}>
        <Text style={ClockStylesON.timeText}>
          {mode === 'clock'
            ? currentTime.toLocaleTimeString('lt-LT', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false,
              })
            : `${currentTime.toLocaleTimeString('lt-LT', {
                hour: '2-digit',
                minute: '2-digit',
              })}:00`}
        </Text>
      </View>

      {showParticipants && (
        <View style={ClockStylesON.participantsList}>
          {upcomingParticipants.length > 0 ? (
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
              }}
            >
              {upcomingParticipants.map((participant) => (
                <View
                  key={participant.NUMBER}
                  style={[
                    ClockStylesON.participantItemContainer,
                    { width: getItemWidth() },
                  ]}
                >
                  <Text
                    style={[
                      ClockStylesON.participantName,
                      { fontSize: getFontSize() },
                    ]}
                    numberOfLines={2}
                    adjustsFontSizeToFit
                    minimumFontScale={0.5}
                  >
                    {participant.NUMBER} {participant.NAME}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={ClockStylesON.noParticipantsText}>
              Nėra startuojančių dalyvių.
            </Text>
          )}
        </View>
      )}
    </View>
  );
}
