import { LayoutAnimation, Platform, UIManager } from 'react-native';

let experimentalEnabled = false;

export function animateListLayout(): void {
  if (Platform.OS === 'web') return;

  if (
    Platform.OS === 'android' &&
    !experimentalEnabled &&
    !(globalThis as { nativeFabricUIManager?: unknown }).nativeFabricUIManager &&
    typeof UIManager.setLayoutAnimationEnabledExperimental === 'function'
  ) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
    experimentalEnabled = true;
  }

  LayoutAnimation.configureNext({
    duration: 240,
    create: {
      type: LayoutAnimation.Types.easeInEaseOut,
      property: LayoutAnimation.Properties.opacity,
    },
    update: {
      type: LayoutAnimation.Types.easeInEaseOut,
    },
    delete: {
      type: LayoutAnimation.Types.easeInEaseOut,
      property: LayoutAnimation.Properties.opacity,
    },
  });
}
