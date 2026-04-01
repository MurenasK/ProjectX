// MainScreen.js
import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  Animated,
  Dimensions,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import { Ionicons } from '@expo/vector-icons';
import { MainStyles } from './styles';
import { getCurrentTimestamp } from '../utils/utils.js';

// simple debounce
function debounce(func, delay) {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
}


export default function MainScreen({ route, navigation }) {
  const { filteredParticipants, offsetMinutes } = route.params;
  const offset = parseInt(offsetMinutes, 10) || 0;

  const [participants, setParticipants] = useState([]);
  const [matchedIndices, setMatchedIndices] = useState([]);
  const [currentMatchIndex, setCurrentMatchIndex] = useState(-1);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const [isSearchVisible, setIsSearchVisible] = useState(false);
  const { width, height } = Dimensions.get('window');

  const rotatedWrapperStyle = {
    width: height,
    height: width,
    transform: [{ rotate: '90deg' }],
    position: 'absolute',
    top: (height - width) / 2,
    left: (width - height) / 2,
    backgroundColor: '#fff',
  };
  

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const flatListRef = useRef(null);

  // highlight key (changes only when minute changes)
  const [currentMinuteKey, setCurrentMinuteKey] = useState(() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() + offset);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  });

  // ---- Upload control refs ----
  const lastUploadTsRef = useRef(null); // Date or null (last successful upload moment)
  const lastUploadedMinuteRef = useRef(null); // "HH:MM" (prevents duplicate minute send)

  // Keep latest values for interval callbacks
  const participantsRef = useRef([]);
  const raktasRef = useRef('');
  const wwwIdRef = useRef('');
  const dayRef = useRef('');
  const offsetRef = useRef(offset);

  useEffect(() => {
    participantsRef.current = participants;
  }, [participants]);

  useEffect(() => {
    offsetRef.current = offset;
  }, [offset]);

  // ----- Helpers -----
  const isSameMinute = (startSeconds, now) => {
    const startHours = Math.floor(startSeconds / 3600);
    const startMinutes = Math.floor((startSeconds % 3600) / 60);
    return startHours === now.getHours() && startMinutes === now.getMinutes();
  };

  const minuteKey = (now) =>
    `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  // ----- Load initial data -----
  useEffect(() => {
    const load = async () => {
      try {
        // WWW_ID + DAY are saved by DBDetailsInputScreen
        const storedWwwId = await AsyncStorage.getItem('WWW_ID');
        const storedDay = await AsyncStorage.getItem('DAY');
        wwwIdRef.current = storedWwwId || '';
        dayRef.current = storedDay || '';

        const fileUri = `${FileSystem.documentDirectory}content.json`;
        const fileInfo = await FileSystem.getInfoAsync(fileUri);

        if (fileInfo.exists) {
          const content = await FileSystem.readAsStringAsync(fileUri);
          const json = JSON.parse(content);

          setParticipants(json.PARTICIPANTS || []);

          // raktas from file if present; otherwise fall back to AsyncStorage
          if (json.raktas) {
            raktasRef.current = String(json.raktas);
          } else {
            const storedKey = await AsyncStorage.getItem('raktas');
            raktasRef.current = storedKey || '';
          }
        } else {
          const saved = await AsyncStorage.getItem('PARTICIPANTS');
          const storedKey = await AsyncStorage.getItem('raktas');

          if (saved) setParticipants(JSON.parse(saved));
          raktasRef.current = storedKey || '';
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  // ----- Minute tick (for highlight) -----
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      now.setMinutes(now.getMinutes() + offsetRef.current);
      const key = minuteKey(now);

      setCurrentMinuteKey((prev) => (prev === key ? prev : key));
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // ----- Persist helper -----
  const saveUpdatedParticipants = async (updated) => {
    const fileUri = `${FileSystem.documentDirectory}content.json`;
    try {
      const fileInfo = await FileSystem.getInfoAsync(fileUri);
      if (fileInfo.exists) {
        const content = await FileSystem.readAsStringAsync(fileUri);
        const json = JSON.parse(content);
        json.PARTICIPANTS = updated;
        await FileSystem.writeAsStringAsync(fileUri, JSON.stringify(json));
      }

      // keep AsyncStorage in sync so other screens see new data
      await AsyncStorage.setItem('PARTICIPANTS', JSON.stringify(updated));
    } catch (error) {
      console.error('Error saving:', error);
    }
  };

  // ----- Upload (Option B) -----
  const uploadModifiedParticipants = async () => {
    const key = raktasRef.current;
    const wwwId = wwwIdRef.current;
    const day = dayRef.current;

    if (!key || !wwwId || !day) return;

    // ✅ send 1-minute group earlier
    const now = new Date();
    now.setMinutes(now.getMinutes() + offsetRef.current - 1);

    const nowKey = minuteKey(now);
    if (lastUploadedMinuteRef.current === nowKey) return;

    const all = participantsRef.current || [];

    // 1) GRID: everyone scheduled for the (shifted) current minute
    const grid = all.filter((p) => isSameMinute(Number(p.START), now));

    // 2) DELTA: use LAST_CHANGED (real edits), NOT LAST_MODIFIED (which we'll overwrite on send)
    const lastTs = lastUploadTsRef.current;
    const delta = lastTs
      ? all.filter((p) => {
          if (!p.LAST_CHANGED) return false;
          const t = new Date(p.LAST_CHANGED).getTime();
          return Number.isFinite(t) && t > lastTs.getTime();
        })
      : [];

    // UNION by NUMBER
    const map = new Map();
    [...grid, ...delta].forEach((p) => map.set(p.NUMBER, p));
    const toSend = Array.from(map.values());

    // mark attempt for this minute; if request fails we clear to allow retry
    lastUploadedMinuteRef.current = nowKey;

    if (toSend.length === 0) return;

    // ✅ Option B: force LAST_MODIFIED on everything we send (even if unchanged)
    const sentAt = getCurrentTimestamp();
    const toSendStamped = toSend.map((p) => ({
      ...p,
      LAST_MODIFIED: sentAt,
    }));

    try {
      const response = await fetch(
        `https://dbsportas.lt/ajaxvarz.php?action=su&varz=${wwwId}&diena=${day}&raktas=${key}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(toSendStamped), // ✅ send array only
        }
      );

      if (!response.ok) throw new Error(`Server error: ${response.status}`);

      // success markers
      lastUploadTsRef.current = new Date();

      // persist LAST_MODIFIED locally for everyone we sent
      const updatedAll = all.map((p) =>
        map.has(p.NUMBER) ? { ...p, LAST_MODIFIED: sentAt } : p
      );

      participantsRef.current = updatedAll;
      setParticipants(updatedAll);
      await saveUpdatedParticipants(updatedAll);

      console.log(
        `Uploaded ${toSendStamped.length} participants (grid ${grid.length} + delta ${delta.length})`
      );
    } catch (err) {
      console.error('Upload failed:', err);
      lastUploadedMinuteRef.current = null; // allow retry within same minute if failed
    }
  };

  // ----- Upload interval (once per minute, set up once) -----
  useEffect(() => {
    const id = setInterval(() => {
      uploadModifiedParticipants();
    }, 60 * 1000);

    return () => clearInterval(id);
  }, []);

  // ----- Visible participants -----
  const visibleParticipants = useMemo(() => {
    return participants
      .filter((p) => filteredParticipants.some((f) => f.NUMBER === p.NUMBER))
      .sort((a, b) => Number(a.START) - Number(b.START));
  }, [participants, filteredParticipants]);

  // ----- Search matching -----
  useEffect(() => {
    const handler = debounce(() => {
      if (searchQuery) {
        const matches = visibleParticipants
          .map((p, i) =>
            p.NAME.toLowerCase().includes(searchQuery.toLowerCase()) ? i : null
          )
          .filter((i) => i !== null);
        setMatchedIndices(matches);
        setCurrentMatchIndex(matches.length > 0 ? 0 : -1);
      } else {
        setMatchedIndices([]);
        setCurrentMatchIndex(-1);
      }
    }, 300);

    handler();
  }, [searchQuery, visibleParticipants]);

  const scrollToMatch = (index) => {
    flatListRef.current?.scrollToIndex({ index, animated: true });
  };

  const navigateToMatch = (direction) => {
    if (matchedIndices.length === 0) return;
    const nextIndex =
      direction === 'next'
        ? (currentMatchIndex + 1) % matchedIndices.length
        : (currentMatchIndex - 1 + matchedIndices.length) % matchedIndices.length;

    setCurrentMatchIndex(nextIndex);
    scrollToMatch(matchedIndices[nextIndex]);
  };

  const toggleExpand = () => {
    setIsExpanded((prev) => !prev);
    Animated.timing(fadeAnim, {
      toValue: isExpanded ? 0 : 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  };

  const toggleSearchBox = () => {
    setIsSearchVisible((prev) => !prev);
    setSearchQuery('');
  };

  // ----- Change handlers (set LAST_CHANGED for real edits) -----
  const handleCheckboxChange = (participant) => {
    const ts = getCurrentTimestamp();
    const updated = participants.map((p) =>
      p.NUMBER === participant.NUMBER
        ? {
            ...p,
            STARTED: p.STARTED === 'checked' ? '' : 'checked',
            LAST_CHANGED: ts, // ✅ real edit timestamp
            LAST_MODIFIED: ts, // optional: keep in sync at edit time too
          }
        : p
    );
    setParticipants(updated);
    saveUpdatedParticipants(updated);
  };

  const handleNoteChange = (participant, text) => {
    const ts = getCurrentTimestamp();
    const updated = participants.map((p) =>
      p.NUMBER === participant.NUMBER
        ? { ...p, NOTES: text, LAST_CHANGED: ts, LAST_MODIFIED: ts }
        : p
    );
    setParticipants(updated);
    saveUpdatedParticipants(updated);
  };

  const handleCardChange = (participant, text) => {
    const ts = getCurrentTimestamp();
    const updated = participants.map((p) =>
      p.NUMBER === participant.NUMBER
        ? { ...p, CARD: text, LAST_CHANGED: ts, LAST_MODIFIED: ts }
        : p
    );
    setParticipants(updated);
    saveUpdatedParticipants(updated);
  };

  const formatTime = (timeInSeconds) => {
    const h = Math.floor(timeInSeconds / 3600);
    const m = Math.floor((timeInSeconds % 3600) / 60);
    const s = timeInSeconds % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(
      2,
      '0'
    )}`;
  };

  const highlightText = (text, query) => {
    if (!query) return <Text>{text}</Text>;
    const regex = new RegExp(`(${query})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, index) =>
      regex.test(part) ? (
        <Text key={index} style={{ color: 'red', fontWeight: 'bold' }}>
          {part}
        </Text>
      ) : (
        <Text key={index}>{part}</Text>
      )
    );
  };

  const isSameTime = (startSeconds, minuteKeyStr) => {
    const startHours = Math.floor(startSeconds / 3600);
    const startMinutes = Math.floor((startSeconds % 3600) / 60);
    const key = `${String(startHours).padStart(2, '0')}:${String(startMinutes).padStart(
      2,
      '0'
    )}`;
    return key === minuteKeyStr;
  };

  const renderItem = useCallback(
    ({ item, index }) => {
      const showStart = index === 0 || item.START !== visibleParticipants[index - 1].START;
      const highlight = isSameTime(Number(item.START), currentMinuteKey);

      return (
        <View>
          {showStart && (
            <View
              style={[
                MainStyles.startTextContainer,
                highlight && { backgroundColor: '#A1D297' },
              ]}
            >
              <Text style={MainStyles.startText}>{formatTime(Number(item.START))}</Text>
            </View>
          )}

          <View
            style={[
              MainStyles.participantWrapper,
              highlight && { backgroundColor: '#A1D297' },
            ]}
          >
            <View style={MainStyles.participantContainer}>
              <View style={MainStyles.participantLeft}>
                <Text style={MainStyles.participantText}>Numeris: {item.NUMBER}</Text>
                <Text style={MainStyles.participantText}>
                  Pavardė, Vardas: {highlightText(item.NAME, searchQuery)}
                </Text>
                <Text style={MainStyles.participantText}>Grupė: {item.CLASS}</Text>
              </View>

              <View style={MainStyles.cardBox}>
                <TextInput
                  style={MainStyles.cardInput}
                  value={item.CARD || ''}
                  onChangeText={(text) => handleCardChange(item, text)}
                  keyboardType="numeric"
                />
              </View>

              <TextInput
                style={MainStyles.notesInput}
                value={item.NOTES || ''}
                placeholder="komentaras"
                placeholderTextColor="#C2C1C1"
                onChangeText={(text) => handleNoteChange(item, text)}
              />

              <TouchableOpacity
                style={MainStyles.checkboxContainer}
                onPress={() => handleCheckboxChange(item)}
              >
                <View
                  style={[
                    MainStyles.checkbox,
                    item.STARTED === 'checked' ? MainStyles.checked : MainStyles.unchecked,
                  ]}
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      );
    },
    [visibleParticipants, currentMinuteKey, searchQuery]
  );

  if (loading) {
    return (
      <View style={MainStyles.loadingContainer}>
        <ActivityIndicator size="large" color="#4CAF50" />
        <Text>Loading data...</Text>
      </View>
    );
  }

  return (
    <View style={MainStyles.rotatedScreenOuter}>
      <View
        style={[
          MainStyles.rotatedScreenInner,
          {
            width: height,
            height: width,
            top: (height - width) / 2,
            left: (width - height) / 2,
          },
        ]}
      >
        <View style={MainStyles.container}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={MainStyles.rotatedCloseButton}
          >
            <Ionicons name="close" size={32} color="black" />
          </TouchableOpacity>

          {isSearchVisible && (
            <View style={MainStyles.searchBox}>
              <TextInput
                style={MainStyles.searchInput}
                placeholder="Ieškokite pagal vardą ar pavardę"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              <TouchableOpacity
                style={MainStyles.navButton}
                onPress={() => navigateToMatch('prev')}
              >
                <Ionicons name="arrow-up" size={10} color="white" />
              </TouchableOpacity>
              <TouchableOpacity
                style={MainStyles.navButton}
                onPress={() => navigateToMatch('next')}
              >
                <Ionicons name="arrow-down" size={10} color="white" />
              </TouchableOpacity>
            </View>
          )}

          <FlatList
            ref={flatListRef}
            data={visibleParticipants}
            extraData={currentMinuteKey}
            keyExtractor={(item) => item.NUMBER.toString()}
            contentContainerStyle={MainStyles.scrollContainer}
            getItemLayout={(_, index) => ({ length: 150, offset: 150 * index, index })}
            renderItem={renderItem}
          />

          <View style={MainStyles.floatingButtonContainer}>
            <Animated.View style={[MainStyles.extraButtonsContainer, { opacity: fadeAnim }]}>
              <TouchableOpacity style={MainStyles.extraButton} onPress={toggleSearchBox}>
                <Ionicons name="search-outline" size={24} color="white" />
              </TouchableOpacity>
            </Animated.View>

            <TouchableOpacity style={MainStyles.floatingButton} onPress={toggleExpand}>
              <Ionicons
                name={isExpanded ? 'remove-outline' : 'ellipsis-horizontal-outline'}
                size={32}
                color="white"
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
}
