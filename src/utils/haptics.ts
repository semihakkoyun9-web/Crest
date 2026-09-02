// Web equivalent of expo-haptics using navigator.vibrate
export const Haptics = {
  impactAsync: (style: 'light' | 'medium' | 'heavy' = 'medium') => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      switch (style) {
        case 'light':
          navigator.vibrate(10);
          break;
        case 'medium':
          navigator.vibrate(30);
          break;
        case 'heavy':
          navigator.vibrate([40, 10, 40]);
          break;
      }
    }
  },
  notificationAsync: (type: 'success' | 'warning' | 'error' = 'success') => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      switch (type) {
        case 'success':
          navigator.vibrate([20, 10, 40]);
          break;
        case 'warning':
          navigator.vibrate([30, 20, 30]);
          break;
        case 'error':
          navigator.vibrate([40, 30, 40, 30, 40]);
          break;
      }
    }
  },
};
