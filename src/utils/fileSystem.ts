// Web equivalent of expo-file-system and expo-image-picker
// In a real web app, we might use IndexedDB to store Blobs.
// Here we simulate copying a file by reading it as a Data URL to act as our "image_uri".

export const pickImage = async (): Promise<string | null> => {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        resolve(dataUrl); // This acts as our image_uri
      };
      reader.readAsDataURL(file);
    };
    input.click();
  });
};
