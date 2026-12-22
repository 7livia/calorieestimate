import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Dimensions,
  StatusBar,
  Animated,
} from 'react-native';
import {
  Camera,
  useCameraDevice,
  useFrameProcessor,
  runAtTargetFps,
  runAsync,
} from 'react-native-vision-camera';
// VisionCamera v3 frame processors run on react-native-worklets-core,
// not Reanimated, so Reanimated's runOnJS does not work in them.
import { Worklets } from 'react-native-worklets-core';
import { detectCardAndPlate } from './frameProcessors/detectCardAndPlate';
import { ScaleOverlay, getCardGuide } from './components/ScaleOverlay';
import { MeasurementResult } from './components/MeasurementResult';
import type { DetectionResult } from './types';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
// Card guide position — the detector uses the same box (converted to frame pixels)
const GUIDE = getCardGuide(SCREEN_W, SCREEN_H);

interface Props {
  onProceed: (imagePath: string, detection: DetectionResult) => void;
  onBack: () => void;
}

export default function CameraRulerScreen({ onProceed, onBack }: Props) {
  // v3 API: useCameraDevices() returns an array; useCameraDevice picks one
  const device = useCameraDevice('back');
  const cameraRef = useRef<Camera>(null);

  const [hasPermission, setHasPermission] = useState(false);
  const [permissionChecked, setPermissionChecked] = useState(false);
  const [detection, setDetection] = useState<DetectionResult | null>(null);
  const [locked, setLocked] = useState(false);
  const [snapshot, setSnapshot] = useState<string | null>(null);

  // Ref so the frame-processor callback never sees a stale `locked` value
  const lockedRef = useRef(false);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const lockAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    (async () => {
      // v3 returns 'granted' | 'denied' (v2 used 'authorized')
      const status = await Camera.requestCameraPermission();
      setHasPermission(status === 'granted');
      setPermissionChecked(true);
    })();
  }, []);

  // Pulse animation when card is detected
  useEffect(() => {
    if (detection?.cardDetected && !locked) {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.04, duration: 600, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        ])
      );
      loop.start();
      return () => {
        loop.stop();
        pulseAnim.setValue(1);
      };
    }
    pulseAnim.setValue(1);
  }, [detection?.cardDetected, locked]);

  // Lock-in animation
  const triggerLock = useCallback(() => {
    Animated.spring(lockAnim, {
      toValue: 1,
      tension: 80,
      friction: 6,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleDetection = useCallback((result: DetectionResult) => {
    if (!lockedRef.current) {
      setDetection(result);
    }
  }, []);

  // Bridge from the frame-processor thread back to React state
  const handleDetectionJS = useMemo(
    () => Worklets.createRunInJsFn(handleDetection),
    [handleDetection]
  );

  const frameProcessor = useFrameProcessor((frame) => {
    'worklet';
    // v3 removed the frameProcessorFps prop — throttle inside the worklet instead
    runAtTargetFps(10, () => {
      'worklet';
      // runAsync keeps detection off the preview thread so the viewfinder
      // doesn't stutter; frames are dropped while a previous one is still running
      runAsync(frame, () => {
        'worklet';
        const result = detectCardAndPlate(frame, GUIDE);
        handleDetectionJS(result);
      });
    });
  }, [handleDetectionJS]);

  const handleCapture = useCallback(async () => {
    // Capture is allowed without a detected card: the guide then provides the scale
    if (!detection || !cameraRef.current) return;
    try {
      const photo = await cameraRef.current.takePhoto({ qualityPrioritization: 'quality' });
      lockedRef.current = true;
      setSnapshot(photo.path);
      setLocked(true);
      triggerLock();
    } catch (e) {
      console.error('Capture failed', e);
    }
  }, [detection, triggerLock]);

  const handleReset = useCallback(() => {
    lockedRef.current = false;
    setLocked(false);
    setSnapshot(null);
    setDetection(null);
    lockAnim.setValue(0);
  }, []);

  if (!hasPermission) {
    return (
      <View style={styles.centered}>
        <Text style={styles.permText}>
          {permissionChecked ? 'Camera permission required' : 'Requesting camera…'}
        </Text>
        <TouchableOpacity onPress={onBack} style={{ marginTop: 16 }}>
          <Text style={[styles.permText, { color: '#c084fc' }]}>← Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!device) {
    return (
      <View style={styles.centered}>
        <Text style={styles.permText}>No camera found</Text>
        <TouchableOpacity onPress={onBack} style={{ marginTop: 16 }}>
          <Text style={[styles.permText, { color: '#c084fc' }]}>← Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* Live Camera */}
      {!locked && (
        <Camera
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          device={device}
          isActive={!locked}
          frameProcessor={frameProcessor}
          // YUV is supported by every camera (many, incl. emulator webcams, reject 'rgb').
          // The detector reads the Y plane directly as brightness.
          pixelFormat="yuv"
          photo
        />
      )}

      {/* Viewfinder overlay */}
      {!locked && (
        <ScaleOverlay
          detection={detection}
          pulseAnim={pulseAnim}
          screenW={SCREEN_W}
          screenH={SCREEN_H}
        />
      )}

      {/* Instruction banner */}
      {!locked && (
        <View style={styles.instructionBanner}>
          <View style={styles.instructionInner}>
            <Text style={styles.instructionTitle}>
              {detection?.cardDetected
                ? '✓ Card found — tap to capture'
                : 'Fit a bank card into the frame'}
            </Text>
            <Text style={styles.instructionSub}>
              {detection?.cardDetected
                ? 'Keep the plate in view above the card'
                : 'The card is the ruler (85.6 × 54 mm). Hold the phone straight above.'}
            </Text>
          </View>
        </View>
      )}

      {/* Capture button */}
      {!locked && (
        <View style={styles.captureRow}>
          <TouchableOpacity
            style={[
              styles.captureBtn,
              detection?.cardDetected && styles.captureBtnReady,
            ]}
            onPress={handleCapture}
            disabled={!detection}
            activeOpacity={0.8}
          >
            <View style={styles.captureInner} />
          </TouchableOpacity>
        </View>
      )}

      {/* Result panel */}
      {locked && detection && (
        <MeasurementResult
          detection={detection}
          imagePath={snapshot}
          lockAnim={lockAnim}
          onReset={handleReset}
          onProceed={() => {
            if (snapshot) onProceed(snapshot, detection);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000',
  },
  permText: {
    color: '#fff',
    fontSize: 16,
  },
  instructionBanner: {
    position: 'absolute',
    top: 60,
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  instructionInner: {
    backgroundColor: 'rgba(0,0,0,0.62)',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
  },
  instructionTitle: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  instructionSub: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    marginTop: 3,
    textAlign: 'center',
  },
  captureRow: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  captureBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureBtnReady: {
    borderColor: '#c084fc',
  },
  captureInner: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#fff',
  },
});
