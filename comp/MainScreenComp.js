// MainScreenComp.js
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MainScreenStyles } from './styles';
import { loadParticipants } from './participantsStorage';

export default function MainScreenComp({ navigation /*, route*/ }) {
  const [participants, setParticipants] = useState([]);
  const [groupedBuckets, setGroupedBuckets] = useState([[], [], [], []]);
  const [stickyLabels, setStickyLabels] = useState(['', '', '', '']);
  const [loading, setLoading] = useState(true);
  const [layoutReady, setLayoutReady] = useState(false);


  const scrollRefs = [useRef(null), useRef(null), useRef(null), useRef(null)];
  const scrollOffsets = [useRef(0), useRef(0), useRef(0), useRef(0)];
  const scrollHeights = [useRef(0), useRef(0), useRef(0), useRef(0)];
  const containerHeights = [useRef(0), useRef(0), useRef(0), useRef(0)];
  const groupTops = [useRef({}), useRef({}), useRef({}), useRef({})];

  const splitParticipantsByCount = (list) => {
  const classGroups = {};

  list.forEach((p) => {
    if (!classGroups[p.CLASS]) classGroups[p.CLASS] = [];
    classGroups[p.CLASS].push(p);
  });

  Object.keys(classGroups).forEach((className) => {
    classGroups[className].sort((a, b) => a.START - b.START);
  });

  const sortedClasses = Object.entries(classGroups).sort(
    (a, b) => b[1].length - a[1].length
  );

  const buckets = [[], [], [], []];
  const bucketCounts = [0, 0, 0, 0];

  sortedClasses.forEach(([className, members]) => {
    const targetIndex = bucketCounts.indexOf(Math.min(...bucketCounts));
    buckets[targetIndex].push({ className, members });
    bucketCounts[targetIndex] += members.length;
  });

  return buckets;
};

  useEffect(() => {
    const fetchData = async () => {
      try {
        const loaded = await loadParticipants();
        const valid = loaded.filter((p) => !!p.CLASS);
        const buckets = splitParticipantsByCount(valid);
        setParticipants(valid);
        setGroupedBuckets(buckets);
      } catch (err) {
        console.error('Error loading participants:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  useEffect(() => {
    if (!layoutReady) return;

    const pauseDuration = 5000;
    const scrollStep = 30;
    const scrollDelay = 400;
    const timers = [];

    scrollRefs.forEach((ref, index) => {
      let paused = false;

      const loop = async () => {
        if (!ref.current) return;

        const offset = scrollOffsets[index].current;
        const contentHeight = scrollHeights[index].current;
        const viewHeight = containerHeights[index].current;

        if (contentHeight <= viewHeight) {
          timers[index] = setTimeout(loop, scrollDelay);
          return;
        }

        const atBottom =
          offset + viewHeight >= contentHeight - scrollStep;

        if (atBottom && !paused) {
          paused = true;
          await new Promise(r => setTimeout(r, pauseDuration));
          scrollOffsets[index].current = 0;
          ref.current.scrollTo({ y: 0, animated: false });
          await new Promise(r => setTimeout(r, pauseDuration));
          paused = false;
        } else if (!paused) {
          scrollOffsets[index].current += scrollStep;
          ref.current.scrollTo({
            y: scrollOffsets[index].current,
            animated: true,
          });
        }

        timers[index] = setTimeout(loop, scrollDelay);
      };

      loop();
    });

    return () => timers.forEach(clearTimeout);
  }, [layoutReady]);


  const formatTime = (timeInSeconds) => {
    const hours = Math.floor(timeInSeconds / 3600);
    const minutes = Math.floor((timeInSeconds % 3600) / 60);
    const seconds = timeInSeconds % 60;
    const pad = (num) => String(num).padStart(2, '0');
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  };

  if (loading) {
    return (
      <View style={MainScreenStyles.loadingContainer}>
        <ActivityIndicator size="large" color="#4CAF50" />
        <Text>Loading data...</Text>
      </View>
    );
  }

  return (
    <View style={MainScreenStyles.screenContainer}>
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        style={MainScreenStyles.closeButton}
      >
        <Ionicons name="close" size={32} color="#388e3c" />
      </TouchableOpacity>

      {groupedBuckets.map((bucket, columnIndex) => (
        <View
          key={columnIndex}
          style={[
            MainScreenStyles.column,
            columnIndex === 0 && { borderLeftWidth: 0 },
          ]}
        >
          <View style={MainScreenStyles.stickyHeader}>
            <Text style={MainScreenStyles.stickyHeaderText}>
              {stickyLabels[columnIndex]}
            </Text>
          </View>

          <ScrollView
            ref={scrollRefs[columnIndex]}
            style={{ flex: 1, marginTop: 40 }}
            contentContainerStyle={MainScreenStyles.scrollContent}
            onContentSizeChange={(w, h) => {
              scrollHeights[columnIndex].current = h;

              const ready = scrollHeights.every(
                (ref, i) =>
                  ref.current > 0 && containerHeights[i].current > 0
              );

              if (ready) setLayoutReady(true);
            }}

            onLayout={(e) => {
              containerHeights[columnIndex].current =
                e.nativeEvent.layout.height;
            }}
            onScroll={(e) => {
              const y = e.nativeEvent.contentOffset.y;
              const tops = groupTops[columnIndex].current;
              let closest = { name: '', offset: Infinity };

              Object.entries(tops).forEach(([className, top]) => {
                if (top <= y && y - top < closest.offset) {
                  closest = { name: className, offset: y - top };
                }
              });

              setStickyLabels((prev) => {
                const updated = [...prev];
                updated[columnIndex] = closest.name || '';
                return updated;
              });
            }}
            scrollEventThrottle={16}
          >
            {bucket.map(({ className, members }) => (
              <View
                key={className}
                onLayout={(e) => {
                  groupTops[columnIndex].current[className] =
                    e.nativeEvent.layout.y;
                }}
                style={MainScreenStyles.classGroup}
              >
                <Text style={MainScreenStyles.classTitle}>{className}</Text>
                {members.map((participant) => (
                  <View
                    key={participant.NUMBER}
                    style={MainScreenStyles.participantCard}
                  >
                    <Text style={MainScreenStyles.participantText}>
                      {participant.NUMBER} {participant.NAME}
                    </Text>
                    <Text style={MainScreenStyles.timeText}>
                      {formatTime(participant.START)}
                    </Text>
                  </View>
                ))}
              </View>
            ))}
          </ScrollView>
        </View>
      ))}
    </View>
  );
}
