import { toast } from "react-toastify";
import { DISPLAY_NAME_MAX_LENGTH } from "./constants";

const adjectives = [
  "Other",
  "New",
  "Good",
  "Old",
  "Little",
  "Great",
  "Small",
  "Young",
  "Long",
  "Black",
  "High",
  "Only",
  "Big",
  "White",
  "Political",
  "Red",
  "Blue",
  "Green",
  "Happy",
  "Sad",
  "Bright",
  "Dark",
  "Soft",
  "Hard",
  "Quiet",
  "Bold",
  "Brave",
  "Calm",
  "Careful",
  "Clever",
  "Cool",
  "Curious",
  "Eager",
  "Early",
  "Easy",
  "Fancy",
  "Fast",
  "Fierce",
  "Free",
  "Fresh",
  "Friendly",
  "Funny",
  "Gentle",
  "Giant",
  "Glad",
  "Glowing",
  "Golden",
  "Grand",
  "Honest",
  "Jolly",
  "Kind",
  "Lazy",
  "Light",
  "Lucky",
  "Magic",
  "Major",
  "Merry",
  "Mighty",
  "Modern",
  "Neat",
  "Nice",
  "Noble",
  "Perfect",
  "Pretty",
  "Proud",
  "Quick",
  "Rapid",
  "Rich",
  "Royal",
  "Sharp",
  "Shiny",
  "Silent",
  "Silver",
  "Simple",
  "Smart",
  "Smooth",
  "Snowy",
  "Strong",
  "Sunny",
  "Super",
  "Swift",
  "Tall",
  "Tiny",
  "Tough",
  "Warm",
  "Wild",
  "Wise",
  "Witty"
];

const nouns = [
  "Man",
  "World",
  "Hand",
  "Room",
  "Face",
  "Thing",
  "Place",
  "Door",
  "Woman",
  "House",
  "Money",
  "Father",
  "Government",
  "Country",
  "Mother",
  "Car",
  "Tree",
  "Book",
  "City",
  "Dog",
  "Cat",
  "Child",
  "Phone",
  "Computer",
  "Friend",
  "Bear",
  "Bee",
  "Bird",
  "Bridge",
  "Castle",
  "Cloud",
  "Comet",
  "Dream",
  "Eagle",
  "Earth",
  "Fire",
  "Flower",
  "Forest",
  "Fox",
  "Garden",
  "Ghost",
  "Heart",
  "Hill",
  "Horse",
  "Island",
  "Key",
  "King",
  "Lake",
  "Leaf",
  "Lion",
  "Moon",
  "Mountain",
  "Ocean",
  "Owl",
  "Panda",
  "Path",
  "Planet",
  "Queen",
  "Rain",
  "Rainbow",
  "River",
  "Rocket",
  "Rock",
  "Shadow",
  "Ship",
  "Sky",
  "Snow",
  "Song",
  "Star",
  "Stone",
  "Storm",
  "Story",
  "Sun",
  "Tiger",
  "Tower",
  "Valley",
  "Voice",
  "Wave",
  "Wolf",
  "Wood"
];

export const generate_display_name = (): string => {
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];

  return `${adj}${noun}`;
};

const pattern = /^[A-Za-z0-9 ]+$/;

export const is_valid_display_name = (display_name: string): boolean =>
  display_name.length >= 3 &&
  display_name.length <= DISPLAY_NAME_MAX_LENGTH &&
  pattern.test(display_name);

export const validate_display_name = (display_name: string): boolean => {
  if (display_name.length < 3) {
    toast.error(`Display name must be at least 3 characters`);

    return false;
  }

  if (display_name.length > DISPLAY_NAME_MAX_LENGTH) {
    toast.error(
      `Display name must be at most ${DISPLAY_NAME_MAX_LENGTH} characters`
    );

    return false;
  }

  if (!pattern.test(display_name)) {
    toast.error(
      `Invalid display name. Only letters, numbers and white spaces allowed.`
    );

    return false;
  }

  return true;
};
