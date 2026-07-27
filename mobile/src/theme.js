export const THEMES = {
  light: {
    name: "light",
    background: "#F7F4F7",
    surface: "#FFFFFF",
    surfaceAlt: "#F1EAF1",
    text: "#21131F",
    muted: "#756672",
    primary: "#C12659",
    primaryDark: "#47182F",
    onPrimary: "#FFFFFF",
    onPrimaryDark: "#FFFFFF",
    onPrimaryMuted: "#F7EAF1",
    accent: "#F3B544",
    success: "#087A4B",
    danger: "#B42318",
    border: "#E4DCE3",
    overlay: "rgba(24, 13, 23, 0.58)",
    imageBackground: "#EFE9E8",
    statusBar: "dark"
  },
  dark: {
    name: "dark",
    background: "#100C12",
    surface: "#1C1720",
    surfaceAlt: "#2A2030",
    text: "#FFF8FC",
    muted: "#C9B9C5",
    primary: "#FF5D89",
    primaryDark: "#351326",
    onPrimary: "#21131F",
    onPrimaryDark: "#FFFFFF",
    onPrimaryMuted: "#F7EAF1",
    accent: "#FFD166",
    success: "#55D99D",
    danger: "#FF8A80",
    border: "#443747",
    overlay: "rgba(0, 0, 0, 0.72)",
    imageBackground: "#F1ECEB",
    statusBar: "light"
  },
  contrast: {
    name: "contrast",
    background: "#000000",
    surface: "#090909",
    surfaceAlt: "#171717",
    text: "#FFFFFF",
    muted: "#F0F0F0",
    primary: "#FF4D8B",
    primaryDark: "#31001A",
    onPrimary: "#000000",
    onPrimaryDark: "#FFFFFF",
    onPrimaryMuted: "#FFFFFF",
    accent: "#FFE600",
    success: "#66FF99",
    danger: "#FF7373",
    border: "#FFFFFF",
    overlay: "rgba(0, 0, 0, 0.85)",
    imageBackground: "#FFFFFF",
    statusBar: "light"
  }
};

export const spacing = { xs: 6, sm: 10, md: 16, lg: 24, xl: 32 };
export const radius = { sm: 10, md: 16, lg: 24, pill: 999 };
export const THEME_ORDER = ["system", ...Object.keys(THEMES)];
