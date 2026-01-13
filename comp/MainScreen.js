// MainScreen.js
import React, {
  useEffect,
  useState,
  useRef,
  useMemo,
  useCallback,
} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  Animated,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from "expo-file-system/legacy";
import { Ionicons } from '@expo/vector-icons';
import { MainStyles } from './styles';
import { getCurrentTimestamp, getRecentUpdates } from '../utils/utils.js';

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
  const offset = parseInt(offsetMinutes) || 0;

  const [participants, setParticipants] = useState([]);
  const [matchedIndices, setMatchedIndices] = useState([]);
  const [currentMatchIndex, setCurrentMatchIndex] = useState(-1);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const [isSearchVisible, setIsSearchVisible] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const flatListRef = useRef(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [raktas, setRaktas] = useState("");
  var savedKey = "";

  useEffect(() => {
    const load = async () => {
      try {
        
        const fileUri = `${FileSystem.documentDirectory}content.json`;
        const fileInfo = await FileSystem.getInfoAsync(fileUri);

        if (fileInfo.exists) {
          const content = await FileSystem.readAsStringAsync(fileUri);
          const json = JSON.parse(content);
          setParticipants(json.PARTICIPANTS || []);
          console.log(json);
          if (json.raktas) setRaktas(json.raktas); 
        } else {
          const saved = await AsyncStorage.getItem('PARTICIPANTS');
          savedKey = await AsyncStorage.getItem('raktas');
          if (saved) setParticipants(JSON.parse(saved));
          setRaktas(savedKey);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    const uploadInterval = setInterval(() => {
      uploadModifiedParticipants();
    }, 1000); 

    return () => clearInterval(uploadInterval);
  }, []); 

  const uploadModifiedParticipants = async () => {
  const changed = getRecentUpdates
    ? getRecentUpdates(participants, 10)
    : [];

  if (changed.length === 0) return;
  console.log(raktas);
  
  try {
    const response = await fetch(
      `https://dbsportas.lt/ajaxvarz.php?action=su&varz=2025001&diena=1&raktas=${savedKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded", 
        },
        body: 'data='  +encodeURIComponent(JSON.stringify({ participants: changed })), 
      }
    );
    console.log(JSON.stringify({ participants: changed }));
    if (!response.ok) { 
      throw new Error(`Server error: ${response.status}`); 
    } 
    console.log(`Uploaded ${changed.length} modified participants`); //
    console.log("Upload response:", await response.text()); 
  } catch (err) {
    console.error("Upload failed:", err);
  }
};


  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      now.setMinutes(now.getMinutes() + offset);
      setCurrentTime((prev) => {
        if (
          prev.getHours() !== now.getHours() ||
          prev.getMinutes() !== now.getMinutes()
        ) {
          return now;
        }
        return prev;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [offset]);

  const visibleParticipants = useMemo(() => {
  return participants
    .filter((p) =>
      filteredParticipants.some((f) => f.NUMBER === p.NUMBER)
    )
    .sort((a, b) => Number(a.START) - Number(b.START)); 
  }, [participants, filteredParticipants]);


  useEffect(() => {
    const handler = debounce(() => {
      if (searchQuery) {
        const matches = visibleParticipants
          .map((p, i) =>
            p.NAME.toLowerCase().includes(searchQuery.toLowerCase())
              ? i
              : null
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
        : (currentMatchIndex - 1 + matchedIndices.length) %
          matchedIndices.length;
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

  const handleCheckboxChange = (participant) => {
    const updated = participants.map((p) =>
      p.NUMBER === participant.NUMBER
        ? {
            ...p,
            STARTED: p.STARTED === 'checked' ? '' : 'checked',
            LAST_MODIFIED: getCurrentTimestamp(),
          }
        : p
    );
    setParticipants(updated);
    saveUpdatedParticipants(updated);
  };

  const handleNoteChange = (participant, text) => {
    const updated = participants.map((p) =>
      p.NUMBER === participant.NUMBER
        ? { ...p, NOTES: text, LAST_MODIFIED: getCurrentTimestamp() }
        : p
    );
    setParticipants(updated);
    saveUpdatedParticipants(updated);
  };

  const handleCardChange = (participant, text) => {
    const updated = participants.map((p) =>
      p.NUMBER === participant.NUMBER
        ? { ...p, CARD: text, LAST_MODIFIED: getCurrentTimestamp() }
        : p
    );
    setParticipants(updated);
    saveUpdatedParticipants(updated);
  };

  const formatTime = (timeInSeconds) => {
    const h = Math.floor(timeInSeconds / 3600);
    const m = Math.floor((timeInSeconds % 3600) / 60);
    const s = timeInSeconds % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(
      2,
      '0'
    )}:${String(s).padStart(2, '0')}`;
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

  const isSameTime = (startSeconds, now) => {
    const startHours = Math.floor(startSeconds / 3600);
    const startMinutes = Math.floor((startSeconds % 3600) / 60);
    return (
      startHours === now.getHours() && startMinutes === now.getMinutes()
    );
  };

  const renderItem = useCallback(
    ({ item, index }) => {
      const showStart =
        index === 0 || item.START !== visibleParticipants[index - 1].START;
      const highlight = isSameTime(item.START, currentTime);

      return (
        <View>
          {showStart && (
            <View
              style={[
                MainStyles.startTextContainer,
                highlight && { backgroundColor: '#A1D297' },
              ]}
            >
              <Text style={MainStyles.startText}>
                {formatTime(item.START)}
              </Text>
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
                <Text style={MainStyles.participantText}>
                  Numeris: {item.NUMBER}
                </Text>
                <Text style={MainStyles.participantText}>
                  Pavardė, Vardas:{' '}
                  {highlightText(item.NAME, searchQuery)}
                </Text>
                <Text style={MainStyles.participantText}>
                  Grupė: {item.CLASS}
                </Text>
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
                    item.STARTED === 'checked'
                      ? MainStyles.checked
                      : MainStyles.unchecked,
                  ]}
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      );
    },
    [visibleParticipants, currentTime, searchQuery]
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
    <View style={MainStyles.container}>
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        style={{ position: 'absolute', top: 60, right: 20, zIndex: 10 }}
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
        extraData={currentTime}
        keyExtractor={(item) => item.NUMBER.toString()}
        contentContainerStyle={MainStyles.scrollContainer}
        getItemLayout={(_, index) => ({
          length: 150,
          offset: 150 * index,
          index,
        })}
        renderItem={renderItem}
      />

      <View style={MainStyles.floatingButtonContainer}>
        <Animated.View
          style={[MainStyles.extraButtonsContainer, { opacity: fadeAnim }]}
        >
          <TouchableOpacity
            style={MainStyles.extraButton}
            onPress={toggleSearchBox}
          >
            <Ionicons name="search-outline" size={24} color="white" />
          </TouchableOpacity>
        </Animated.View>

        <TouchableOpacity
          style={MainStyles.floatingButton}
          onPress={toggleExpand}
        >
          <Ionicons
            name={
              isExpanded
                ? 'remove-outline'
                : 'ellipsis-horizontal-outline'
            }
            size={32}
            color="white"
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}
