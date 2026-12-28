// These luminance limits leave at least 3:1 contrast against the base colors of every paper.
const lightInkLimit = 0.23;
const darkInkLimit = 0.21;

function luminance(channels) {
  const [red, green, blue] = channels.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrastingInk(color, channels, onDarkPaper) {
  const enoughContrast = (value) => (onDarkPaper ? value >= darkInkLimit : value <= lightInkLimit);
  if (enoughContrast(luminance(channels))) return color;

  // Shift all channels together to retain their differences until a channel reaches its limit.
  const shift = (offset) =>
    channels.map((channel) =>
      onDarkPaper ? Math.min(255, channel + offset) : Math.max(0, channel - offset),
    );
  let low = 0;
  let high = 255;
  while (high - low > 1) {
    const offset = Math.floor((low + high) / 2);
    if (enoughContrast(luminance(shift(offset)))) high = offset;
    else low = offset;
  }
  return `rgb(${shift(high).join(' ')})`;
}

export function playerInkColors(color) {
  const hex = color.slice(1);
  const pairs = hex.length === 3 ? [...hex].map((digit) => digit.repeat(2)) : hex.match(/../g);
  const channels = pairs.map((channel) => parseInt(channel, 16));
  return {
    light: contrastingInk(color, channels, false),
    dark: contrastingInk(color, channels, true),
  };
}
