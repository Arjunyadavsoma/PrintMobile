/**
 * Onboarding: four value slides with progress dots, skip and next.
 * Completion persists, so onboarding is shown only once.
 */
import React, {useRef, useState} from 'react';
import {Dimensions, FlatList, Pressable, StyleSheet, View, ViewToken} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {Button, Screen, Text} from '../../design-system';
import {useTheme} from '../../design-system';
import {useAppStore} from '../../stores/app';
import {persistOnboardingComplete} from '../../services/storage/settings';

interface Slide {
  icon: string;
  title: string;
  description: string;
}

const SLIDES: Slide[] = [
  {
    icon: 'storefront',
    title: 'Find print shops',
    description: 'Discover nearby printing shops, compare services and real prices before you upload anything.',
  },
  {
    icon: 'upload-file',
    title: 'Upload & configure',
    description: 'Pick documents from your phone, choose paper, sides, copies — even mix color and black-and-white pages.',
  },
  {
    icon: 'payments',
    title: 'Pay securely',
    description: 'Checkout with verified payment handling. Your order exists only after the server confirms it.',
  },
  {
    icon: 'track-changes',
    title: 'Track until pickup',
    description: 'Follow your order from accepted to printing to ready — and get notified when it is done.',
  },
];

export function OnboardingScreen() {
  const theme = useTheme();
  const [index, setIndex] = useState(0);
  const listRef = useRef<FlatList<Slide>>(null);
  const setOnboardingComplete = useAppStore(s => s.setOnboardingComplete);
  const isLast = index === SLIDES.length - 1;

  const complete = () => {
    setOnboardingComplete(true);
    persistOnboardingComplete().catch(() => undefined);
  };

  const goNext = () => {
    if (isLast) {
      complete();
      return;
    }
    listRef.current?.scrollToIndex({animated: true, index: index + 1});
  };

  const onViewableItemsChanged = useRef(({viewableItems}: {viewableItems: ViewToken[]}) => {
    const first = viewableItems.find(item => item.isViewable);
    if (first && typeof first.index === 'number') {
      setIndex(first.index);
    }
  }).current;

  return (
    <Screen scroll={false}>
      <View style={styles.topRow}>
        <Text variant="heading">Welcome to Printelyx</Text>
        <Pressable onPress={complete} accessibilityRole="button" accessibilityLabel="Skip onboarding">
          <Text variant="body" style={{color: theme.palette.inkMuted}}>
            Skip
          </Text>
        </Pressable>
      </View>
      <FlatList
        ref={listRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={item => item.title}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{itemVisiblePercentThreshold: 60}}
        renderItem={({item}) => (
          <View style={[styles.slide, {width: Dimensions.get('window').width - 32}]}>
            <View style={[styles.iconWell, {backgroundColor: theme.palette.brandSoft}]}>
              <MaterialIcons name={item.icon} size={40} color={theme.palette.brand.primary} />
            </View>
            <Text variant="title" align="center" style={styles.slideTitle}>
              {item.title}
            </Text>
            <Text variant="body" color="secondary" align="center">
              {item.description}
            </Text>
          </View>
        )}
      />
      <View style={styles.dots} accessibilityLabel={`Step ${index + 1} of ${SLIDES.length}`}>
        {SLIDES.map((slide, dotIndex) => (
          <View
            key={slide.title}
            style={[styles.dot, dotIndex === index ? {backgroundColor: theme.palette.brand.primary} : {backgroundColor: theme.palette.borderStrong}]}
          />
        ))}
      </View>
      <Button label={isLast ? 'Get started' : 'Next'} onPress={goNext} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  slide: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  iconWell: {
    width: 96,
    height: 96,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  slideTitle: {
    marginBottom: 12,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
