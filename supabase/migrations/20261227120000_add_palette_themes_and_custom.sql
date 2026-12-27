-- Extend profile theme choices with the remaining Premium Collection palettes
-- and the Customized option. The custom colours themselves stay on the device
-- (localStorage: ap_custom_theme); profiles.theme stores only 'Customized'.

alter table public.profiles drop constraint if exists profiles_theme_check;
alter table public.profiles
  add constraint profiles_theme_check
  check (theme = any (array[
    'Orangutan Orange',
    'Colorate Gray',
    'Patina Green',
    'Brown Boots',
    'Cyan Blue',
    'AIOU Blue',
    'Teal Mint Luxury',
    'Modern Neutral Luxury',
    'Nordic Blue Luxury',
    'Crimson Rose Luxury',
    'Royal Violet Luxury',
    'Blush Pink Luxury',
    'Smoky Lavender Luxury',
    'Warm Mocha Luxury',
    'Forest & Olive Luxury',
    'Midnight Slate Luxury',
    'Burgundy Rose Luxury',
    'Customized'
  ]));
