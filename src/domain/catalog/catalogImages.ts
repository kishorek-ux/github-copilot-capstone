import aromaticChickenCurry from '../../resources/Aromatic Chicken Curry with Cilantro.png';
import chickenBiryani from '../../resources/Golden Chicken Biryani Feast.png';
import crispyMasalaDosa from '../../resources/Crispy Masala Dosa Thali.png';
import crispyPesarattu from '../../resources/Crispy Pesarattu with South Indian Chutneys.png';
import curdRice from '../../resources/Colorful Curd Rice with Pickle.png';
import filterCoffee from '../../resources/Frothy South Indian Filter Coffee.png';
import gulabJamun from '../../resources/Glossy Gulab Jamun with Pistachios.png';
import idli from '../../resources/South Indian Idli Platter Trio.png';
import meduVada from '../../resources/Golden Medu Vadas with Chutneys and Sambar.png';
import paneerButterMasala from '../../resources/Creamy Paneer Butter Masala Feast.png';
import plainDosa from '../../resources/Golden Dosa with Chutneys and Sambar.png';
import pongal from '../../resources/South Indian Ven Pongal Feast.png';
import sambarRice from '../../resources/Vibrant South Indian Sambar Rice Thali.png';
import sharedRestaurantImage from '../../resources/Vibrant Indian-Inspired Feast Spread.png';
import upma from '../../resources/South Indian Upma Feast.png';
import vegThali from '../../resources/Vibrant Indian Vegetarian Thali Feast.png';

const localImageUrls = new Map<string, string>([
  ['src/resources/Aromatic Chicken Curry with Cilantro.png', aromaticChickenCurry],
  ['src/resources/Colorful Curd Rice with Pickle.png', curdRice],
  ['src/resources/Crispy Masala Dosa Thali.png', crispyMasalaDosa],
  ['src/resources/Crispy Pesarattu with South Indian Chutneys.png', crispyPesarattu],
  ['src/resources/Creamy Paneer Butter Masala Feast.png', paneerButterMasala],
  ['src/resources/Frothy South Indian Filter Coffee.png', filterCoffee],
  ['src/resources/Golden Chicken Biryani Feast.png', chickenBiryani],
  ['src/resources/Golden Dosa with Chutneys and Sambar.png', plainDosa],
  ['src/resources/Golden Medu Vadas with Chutneys and Sambar.png', meduVada],
  ['src/resources/Glossy Gulab Jamun with Pistachios.png', gulabJamun],
  ['src/resources/South Indian Idli Platter Trio.png', idli],
  ['src/resources/South Indian Upma Feast.png', upma],
  ['src/resources/South Indian Ven Pongal Feast.png', pongal],
  ['src/resources/Vibrant Indian-Inspired Feast Spread.png', sharedRestaurantImage],
  ['src/resources/Vibrant Indian Vegetarian Thali Feast.png', vegThali],
  ['src/resources/Vibrant South Indian Sambar Rice Thali.png', sambarRice],
]);

export function resolveCatalogImage(imageRef: string | undefined): string | undefined {
  return imageRef ? localImageUrls.get(imageRef) : undefined;
}
