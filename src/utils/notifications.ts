export const requestNotificationPermission = async () => {
  if (!('Notification' in window)) {
    console.log('This browser does not support notifications.');
    return false;
  }
  if (Notification.permission === 'granted') {
    return true;
  }
  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }
  return false;
};

export const scheduleLocalNotification = (title: string, body: string, targetDate: Date) => {
  const timeToWait = targetDate.getTime() - Date.now();
  
  if (timeToWait <= 0) return;

  // In a real mobile app using Expo, we would use expo-notifications.
  // Here in the web environment, we simulate it with a timeout.
  setTimeout(() => {
    if (Notification.permission === 'granted') {
      new Notification(title, {
        body,
        icon: '/favicon.ico'
      });
    } else {
      // Fallback for when notifications aren't allowed but app is open
      alert(`${title}\n${body}`);
    }
  }, timeToWait);
};
