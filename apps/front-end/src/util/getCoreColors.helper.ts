

export function getCoreColors(): string[] {
  const style = getComputedStyle(document.documentElement);
  return [
    style.getPropertyValue('--color-coreColorOne').trim(),
    style.getPropertyValue('--color-coreColorTwo').trim(),
    style.getPropertyValue('--color-coreColorThree').trim(),
    style.getPropertyValue('--color-coreColorFour').trim(),
    style.getPropertyValue('--color-coreColorFive').trim(),
    style.getPropertyValue('--color-coreColorSix').trim(),
    style.getPropertyValue('--color-coreColorSeven').trim(),
  ];
}
