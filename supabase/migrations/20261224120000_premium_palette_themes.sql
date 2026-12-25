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
    'Blush Pink Luxury'
  ]));
