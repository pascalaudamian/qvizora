import type { TriviaQuestion } from '../types';
import { ART_CULTURE_MEGA_EN, ART_CULTURE_MEGA_RO } from './artCulture';
import { GAMING_MEGA_EN, GAMING_MEGA_RO } from './gaming';
import { GENERAL_KNOWLEDGE_MEGA_EN, GENERAL_KNOWLEDGE_MEGA_RO } from './generalKnowledge';
import { GEOGRAPHY_MEGA_EN, GEOGRAPHY_MEGA_RO } from './geography';
import { HISTORY_MEGA_EN, HISTORY_MEGA_RO } from './history';
import { LITERATURE_MEGA_EN, LITERATURE_MEGA_RO } from './literature';
import { MOVIES_TV_MEGA_EN, MOVIES_TV_MEGA_RO } from './moviesTv';
import { MUSIC_MEGA_EN, MUSIC_MEGA_RO } from './music';
import { NATURE_MEGA_EN, NATURE_MEGA_RO } from './nature';
import { SCIENCE_MEGA_EN, SCIENCE_MEGA_RO } from './science';
import { SPORTS_MEGA_EN, SPORTS_MEGA_RO } from './sports';
import { TECHNOLOGY_MEGA_EN, TECHNOLOGY_MEGA_RO } from './technology';

export const MEGA_BANK_EN: TriviaQuestion[] = [
  ...GENERAL_KNOWLEDGE_MEGA_EN,
  ...GEOGRAPHY_MEGA_EN,
  ...HISTORY_MEGA_EN,
  ...SCIENCE_MEGA_EN,
  ...TECHNOLOGY_MEGA_EN,
  ...MOVIES_TV_MEGA_EN,
  ...MUSIC_MEGA_EN,
  ...SPORTS_MEGA_EN,
  ...GAMING_MEGA_EN,
  ...LITERATURE_MEGA_EN,
  ...ART_CULTURE_MEGA_EN,
  ...NATURE_MEGA_EN,
];

export const MEGA_BANK_RO: TriviaQuestion[] = [
  ...GENERAL_KNOWLEDGE_MEGA_RO,
  ...GEOGRAPHY_MEGA_RO,
  ...HISTORY_MEGA_RO,
  ...SCIENCE_MEGA_RO,
  ...TECHNOLOGY_MEGA_RO,
  ...MOVIES_TV_MEGA_RO,
  ...MUSIC_MEGA_RO,
  ...SPORTS_MEGA_RO,
  ...GAMING_MEGA_RO,
  ...LITERATURE_MEGA_RO,
  ...ART_CULTURE_MEGA_RO,
  ...NATURE_MEGA_RO,
];
