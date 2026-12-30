import { type Theme, webDarkTheme, webLightTheme } from '@fluentui/react-components';
import type { Brand } from '../data/model';

interface ActionColors {
  light: readonly [base: string, hover: string, pressed: string];
  dark: readonly [base: string, hover: string, pressed: string];
}

const actions: Record<Brand, ActionColors> = {
  Relay: {light:['#a53d25','#92331e','#792a19'], dark:['#ff9878','#ffad93','#f98867']},
  Forge: {light:['#185795','#124a82','#103b68'], dark:['#8ccdff','#a7d9ff','#72b9ed']},
  Form:  {light:['#106354','#0d5447','#084238'], dark:['#88e1bb','#a2ebce','#70cca6']},
  Pulse: {light:['#80266e','#6d1f5d','#59164b'], dark:['#fba9e6','#ffbfef','#e890d4']}
};

// Fluent passes theme tokens to portals even when the application shell's styles stay local.
export function projectTheme(brand: Brand, dark: boolean): Theme {
  const [base, hover, pressed] = actions[brand][dark ? 'dark' : 'light'];
  return {
    ...(dark ? webDarkTheme : webLightTheme),
    colorBrandBackground: base,
    colorBrandBackgroundHover: hover,
    colorBrandBackgroundPressed: pressed,
    colorNeutralForegroundOnBrand: dark ? '#211e19' : '#ffffff',
    colorBrandForeground1: base,
    colorBrandStroke1: base,
    colorCompoundBrandBackground: base,
    colorCompoundBrandBackgroundHover: hover,
    colorCompoundBrandBackgroundPressed: pressed,
    colorNeutralForeground2BrandHover: hover,
    colorNeutralForeground2BrandPressed: pressed
  };
}
