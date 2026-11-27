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

const MAX_TIMEOUT_MS = 2_147_483_647; // ~24.8 days (32-bit signed int max)

export const scheduleLocalNotification = (title: string, body: string, targetDate: Date) => {
  const timeToWait = targetDate.getTime() - Date.now();
  
  if (timeToWait <= 0) return;

  // Prevent 32-bit setTimeout overflow for dates more than ~24.8 days away
  if (timeToWait > MAX_TIMEOUT_MS) {
    setTimeout(() => {
      scheduleLocalNotification(title, body, targetDate);
    }, MAX_TIMEOUT_MS);
    return;
  }

  setTimeout(() => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, {
        body,
        icon: '/favicon.ico'
      });
    } else if (document.visibilityState === 'visible') {
      // Fallback only when app is actively open
      alert(`${title}\n${body}`);
    }
  }, timeToWait);
};
