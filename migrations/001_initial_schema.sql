-- ============================================================================
-- QVIZORA Database Migration: 001_initial_schema.sql
-- Dialect: PostgreSQL 14+ (compatible with PostgreSQL, Supabase, Neon, Cloud SQL)
--
-- Source of truth:
--   - firebase-blueprint.json   (11 core collections & field constraints)
--   - firestore.rules           (enum values, numeric bounds, immutability)
--   - firestore.indexes.json    (composite query indexes)
--   - src/shared/types.ts       (TypeScript data contracts)
--   - src/shared/competitive.ts (DEFAULT_MMR = 1000 -> league 'silver')
--   - src/shared/constants.ts   (DEFAULT_CATEGORIES seed rows)
--
-- Usage:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f migrations/001_initial_schema.sql
--
-- Idempotency:
--   Safe to re-run (uses IF NOT EXISTS, DROP TRIGGER IF EXISTS, ON CONFLICT).
--
-- Normalization notes:
--   - Firestore users_public.friends[]    -> user_friends join table
--   - Firestore matches.participantIds[]  -> match_participants join table
--   - Nested maps/arrays (lifelines, daily_quest_state, category_stats,
--     category_wins, difficulty_stats, combo_stats, standings, pack questions)
--     are stored as typed JSONB columns with jsonb_typeof CHECK guards.
--   - Real-time rooms, ranked queues, active tournaments, and presence are
--     ephemeral in-memory WebSocket state in server.ts and do not require
--     persistent tables.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- Helper Trigger Function: keep updated_at synchronized on row modification
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. users_public  (Firestore: /users_public/{userId})
-- Non-PII public player profile, progression, cosmetics, and ranked stats.
-- Strictly no email or authentication secrets here.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users_public (
  uid                      VARCHAR(128) PRIMARY KEY
                             CHECK (uid ~ '^[a-zA-Z0-9_-]{1,128}$'),
  username                 VARCHAR(24)  NOT NULL
                             CHECK (char_length(username) BETWEEN 2 AND 24),
  avatar_id                VARCHAR(32)  NOT NULL
                             CHECK (char_length(avatar_id) BETWEEN 1 AND 32),
  avatar_color             VARCHAR(16)  NOT NULL
                             CHECK (char_length(avatar_color) BETWEEN 4 AND 16),

  -- Lifetime & periodic leaderboard counters
  total_points             INTEGER      NOT NULL DEFAULT 0
                             CHECK (total_points >= 0),
  weekly_points            INTEGER      NOT NULL DEFAULT 0
                             CHECK (weekly_points >= 0),
  monthly_points           INTEGER      NOT NULL DEFAULT 0
                             CHECK (monthly_points >= 0),
  victories                INTEGER      NOT NULL DEFAULT 0
                             CHECK (victories BETWEEN 0 AND 100000),
  games_played             INTEGER      NOT NULL DEFAULT 0
                             CHECK (games_played >= 0),
  correct_answers          INTEGER      NOT NULL DEFAULT 0
                             CHECK (correct_answers >= 0),
  total_questions          INTEGER      NOT NULL DEFAULT 0
                             CHECK (total_questions >= 0),
  avg_response_ms          NUMERIC(8,2) NOT NULL DEFAULT 0
                             CHECK (avg_response_ms BETWEEN 0 AND 60000),
  xp                       INTEGER      NOT NULL DEFAULT 0
                             CHECK (xp BETWEEN 0 AND 100000000),
  level                    INTEGER      NOT NULL DEFAULT 1
                             CHECK (level BETWEEN 1 AND 500),
  best_streak              INTEGER      NOT NULL DEFAULT 0
                             CHECK (best_streak >= 0),
  badges                   JSONB        NOT NULL DEFAULT '[]'::jsonb
                             CHECK (jsonb_typeof(badges) = 'array'),

  -- Economy, daily check-in streak & daily spin wheel
  q_coins                  INTEGER      NOT NULL DEFAULT 0
                             CHECK (q_coins BETWEEN 0 AND 10000000),
  check_in_streak          INTEGER      NOT NULL DEFAULT 0
                             CHECK (check_in_streak BETWEEN 0 AND 10000),
  longest_check_in_streak  INTEGER      NOT NULL DEFAULT 0
                             CHECK (longest_check_in_streak BETWEEN 0 AND 10000
                                    AND longest_check_in_streak >= check_in_streak),
  last_check_in_date       VARCHAR(10)  NOT NULL DEFAULT ''
                             CHECK (last_check_in_date ~ '^([0-9]{4}-[0-9]{2}-[0-9]{2})?$'),
  total_check_ins          INTEGER      NOT NULL DEFAULT 0
                             CHECK (total_check_ins BETWEEN 0 AND 50000),
  last_spin_date           VARCHAR(10)  NOT NULL DEFAULT ''
                             CHECK (last_spin_date ~ '^([0-9]{4}-[0-9]{2}-[0-9]{2})?$'),
  total_spins              INTEGER      NOT NULL DEFAULT 0
                             CHECK (total_spins BETWEEN 0 AND 50000),

  -- Cosmetics & inventory
  owned_frames             JSONB        NOT NULL DEFAULT '[]'::jsonb
                             CHECK (jsonb_typeof(owned_frames) = 'array'),
  equipped_frame           VARCHAR(32)  NOT NULL DEFAULT 'none'
                             CHECK (char_length(equipped_frame) BETWEEN 1 AND 32),
  avatar_glow              VARCHAR(32)  NOT NULL DEFAULT 'none'
                             CHECK (avatar_glow IN (
                               'none',
                               'pulse-cyan',
                               'aura-violet',
                               'solar-gold',
                               'emerald-wave',
                               'crimson-flare',
                               'aurora-prism'
                             )),
  victory_emote            VARCHAR(32)  NOT NULL DEFAULT 'crown'
                             CHECK (victory_emote IN (
                               'crown',
                               'fireworks',
                               'rocket',
                               'lightning',
                               'starburst',
                               'champ'
                             )),
  lifelines                JSONB        NOT NULL DEFAULT '{"fiftyFifty":0,"extraTime":0}'::jsonb
                             CHECK (jsonb_typeof(lifelines) = 'object'),

  -- Tournaments, quests, achievements & performance telemetry
  tournament_wins          INTEGER      NOT NULL DEFAULT 0
                             CHECK (tournament_wins BETWEEN 0 AND 100000),
  tournaments_played       INTEGER      NOT NULL DEFAULT 0
                             CHECK (tournaments_played BETWEEN 0 AND 200000),
  daily_quest_state        JSONB        NOT NULL DEFAULT '{}'::jsonb
                             CHECK (jsonb_typeof(daily_quest_state) = 'object'),
  claimed_achievements     JSONB        NOT NULL DEFAULT '[]'::jsonb
                             CHECK (jsonb_typeof(claimed_achievements) = 'array'),
  category_stats           JSONB        NOT NULL DEFAULT '{}'::jsonb
                             CHECK (jsonb_typeof(category_stats) = 'object'),
  category_wins            JSONB        NOT NULL DEFAULT '{}'::jsonb
                             CHECK (jsonb_typeof(category_wins) = 'object'),
  difficulty_stats         JSONB        NOT NULL DEFAULT '{}'::jsonb
                             CHECK (jsonb_typeof(difficulty_stats) = 'object'),
  combo_stats              JSONB        NOT NULL DEFAULT '{}'::jsonb
                             CHECK (jsonb_typeof(combo_stats) = 'object'),

  -- Competitive leagues & seasonal rankings (DEFAULT_MMR = 1000 -> silver)
  mmr                      INTEGER      NOT NULL DEFAULT 1000
                             CHECK (mmr BETWEEN 0 AND 5000),
  peak_mmr                 INTEGER      NOT NULL DEFAULT 1000
                             CHECK (peak_mmr BETWEEN 0 AND 5000),
  league                   VARCHAR(16)  NOT NULL DEFAULT 'silver'
                             CHECK (league IN ('bronze', 'silver', 'gold', 'diamond', 'elite')),
  season_key               VARCHAR(10)  NOT NULL DEFAULT ''
                             CHECK (season_key ~ '^([0-9]{4}-[0-9]{2})?$'),
  ranked_wins              INTEGER      NOT NULL DEFAULT 0
                             CHECK (ranked_wins >= 0),
  ranked_losses            INTEGER      NOT NULL DEFAULT 0
                             CHECK (ranked_losses >= 0),
  ranked_matches           INTEGER      NOT NULL DEFAULT 0
                             CHECK (ranked_matches >= 0),
  last_season_claimed      VARCHAR(10)  NOT NULL DEFAULT ''
                             CHECK (last_season_claimed ~ '^([0-9]{4}-[0-9]{2})?$'),
  season_champion_seasons  JSONB        NOT NULL DEFAULT '[]'::jsonb
                             CHECK (jsonb_typeof(season_champion_seasons) = 'array'),

  -- Preferences & cosmetic premium tier
  preferred_language       VARCHAR(2)   NOT NULL DEFAULT 'en'
                             CHECK (preferred_language IN ('en', 'ro')),
  premium_tier             VARCHAR(16)  NOT NULL DEFAULT 'free'
                             CHECK (premium_tier IN ('free', 'premium')),
  premium_theme            VARCHAR(32)  NOT NULL DEFAULT 'default'
                             CHECK (premium_theme IN (
                               'default',
                               'midnight-obsidian',
                               'emerald-cyber',
                               'royal-amethyst',
                               'solar-eclipse'
                             )),

  -- Moderation & anti-cheat status
  suspicion_count          INTEGER      NOT NULL DEFAULT 0
                             CHECK (suspicion_count >= 0),
  is_banned                BOOLEAN      NOT NULL DEFAULT FALSE,
  is_flagged               BOOLEAN      NOT NULL DEFAULT FALSE,

  created_at               TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at               TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. users_private  (Firestore: /users_private/{userId})
-- Isolated PII account record accessible only to owning user or admins.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users_private (
  uid         VARCHAR(128) PRIMARY KEY
                REFERENCES users_public(uid) ON DELETE CASCADE,
  email       VARCHAR(254) NOT NULL UNIQUE
                CHECK (char_length(email) BETWEEN 3 AND 254),
  role        VARCHAR(16)  NOT NULL DEFAULT 'player'
                CHECK (role IN ('player', 'admin')),
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. admins  (Firestore: /admins/{userId})
-- Trusted administrator membership grant marker table.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admins (
  uid         VARCHAR(128) PRIMARY KEY
                REFERENCES users_public(uid) ON DELETE CASCADE,
  email       VARCHAR(254) NOT NULL UNIQUE
                CHECK (char_length(email) BETWEEN 3 AND 254),
  granted_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 4. user_friends  (normalized from Firestore users_public.friends[])
-- Directed/symmetric friend links between registered players.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_friends (
  user_uid    VARCHAR(128) NOT NULL
                REFERENCES users_public(uid) ON DELETE CASCADE,
  friend_uid  VARCHAR(128) NOT NULL
                REFERENCES users_public(uid) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_uid, friend_uid),
  CHECK (user_uid <> friend_uid)
);

-- ----------------------------------------------------------------------------
-- 5. push_tokens  (Firestore: /users_private/{userId}/push_tokens/{tokenId})
-- Private native Expo / web push notification device tokens per user.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS push_tokens (
  id           VARCHAR(128) PRIMARY KEY
                 CHECK (id ~ '^[a-zA-Z0-9_-]{1,128}$'),
  uid          VARCHAR(128) NOT NULL
                 REFERENCES users_private(uid) ON DELETE CASCADE,
  token        VARCHAR(256) NOT NULL
                 CHECK (char_length(token) BETWEEN 16 AND 256),
  platform     VARCHAR(16)  NOT NULL
                 CHECK (platform IN ('ios', 'android', 'web')),
  device_name  VARCHAR(80)  NOT NULL DEFAULT '',
  app_version  VARCHAR(32)  NOT NULL DEFAULT '',
  enabled      BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (uid, token)
);

-- ----------------------------------------------------------------------------
-- 6. categories  (Firestore: /categories/{categoryId})
-- Configurable trivia category metadata managed by admins.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
  id           VARCHAR(128) PRIMARY KEY
                 CHECK (id ~ '^[a-zA-Z0-9_-]{1,128}$'),
  name         VARCHAR(64)  NOT NULL UNIQUE
                 CHECK (char_length(name) BETWEEN 2 AND 64),
  description  VARCHAR(200) NOT NULL DEFAULT '',
  accent       VARCHAR(16)  NOT NULL
                 CHECK (char_length(accent) BETWEEN 4 AND 16),
  enabled      BOOLEAN      NOT NULL DEFAULT TRUE,
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 7. questions  (Firestore: /questions/{questionId})
-- Admin-managed bilingual trivia question bank (4 options, 1 correct index).
-- Note: category is kept without a hard FK so legacy/imported rows do not fail.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS questions (
  id               VARCHAR(128) PRIMARY KEY
                     CHECK (id ~ '^[a-zA-Z0-9_-]{1,128}$'),
  text             VARCHAR(320) NOT NULL
                     CHECK (char_length(text) BETWEEN 8 AND 320),
  normalized_hash  VARCHAR(320) NOT NULL
                     CHECK (char_length(normalized_hash) BETWEEN 4 AND 320),
  category         VARCHAR(64)  NOT NULL
                     CHECK (char_length(category) BETWEEN 2 AND 64),
  difficulty       VARCHAR(16)  NOT NULL
                     CHECK (difficulty IN ('easy', 'medium', 'hard', 'expert')),
  options          JSONB        NOT NULL
                     CHECK (jsonb_typeof(options) = 'array'
                            AND jsonb_array_length(options) = 4),
  correct_index    SMALLINT     NOT NULL
                     CHECK (correct_index BETWEEN 0 AND 3),
  explanation      VARCHAR(400) NOT NULL DEFAULT '',
  status           VARCHAR(16)  NOT NULL DEFAULT 'pending'
                     CHECK (status IN ('approved', 'pending', 'flagged')),
  language         VARCHAR(2)   NOT NULL DEFAULT 'en'
                     CHECK (language IN ('en', 'ro')),
  created_by       VARCHAR(128) NOT NULL
                     CHECK (char_length(created_by) BETWEEN 1 AND 128),
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 8. matches  (Firestore: /matches/{matchId})
-- Completed match history records (immutable after creation).
-- Note: winner_id has no FK because guests or bots can win matches.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS matches (
  id               VARCHAR(128) PRIMARY KEY
                     CHECK (id ~ '^[a-zA-Z0-9_-]{1,128}$'),
  room_code        VARCHAR(16)  NOT NULL
                     CHECK (char_length(room_code) BETWEEN 2 AND 16),
  owner_id         VARCHAR(128) NOT NULL
                     REFERENCES users_public(uid) ON DELETE RESTRICT,
  mode             VARCHAR(24)  NOT NULL
                     CHECK (mode IN ('solo', 'multiplayer_classic', 'multiplayer_turn')),
  category         VARCHAR(64)  NOT NULL
                     CHECK (char_length(category) BETWEEN 2 AND 64),
  winner_name      VARCHAR(32)  NOT NULL
                     CHECK (char_length(winner_name) BETWEEN 1 AND 32),
  winner_id        VARCHAR(128) NOT NULL
                     CHECK (char_length(winner_id) BETWEEN 1 AND 128),
  player_score     INTEGER      NOT NULL
                     CHECK (player_score BETWEEN 0 AND 25000),
  player_rank      SMALLINT     NOT NULL
                     CHECK (player_rank BETWEEN 1 AND 8),
  total_players    SMALLINT     NOT NULL
                     CHECK (total_players BETWEEN 1 AND 8),
  correct_count    SMALLINT     NOT NULL
                     CHECK (correct_count BETWEEN 0 AND 20),
  total_questions  SMALLINT     NOT NULL
                     CHECK (total_questions BETWEEN 1 AND 20),
  accuracy_pct     NUMERIC(5,2) NOT NULL
                     CHECK (accuracy_pct BETWEEN 0 AND 100),
  avg_response_ms  NUMERIC(8,2) NOT NULL
                     CHECK (avg_response_ms BETWEEN 0 AND 60000),
  standings        JSONB        NOT NULL
                     CHECK (jsonb_typeof(standings) = 'array'
                            AND jsonb_array_length(standings) <= 8),
  is_ranked        BOOLEAN      NOT NULL DEFAULT FALSE,
  rating_before    INTEGER
                     CHECK (rating_before IS NULL OR rating_before BETWEEN 0 AND 5000),
  rating_after     INTEGER
                     CHECK (rating_after IS NULL OR rating_after BETWEEN 0 AND 5000),
  rating_delta     SMALLINT
                     CHECK (rating_delta IS NULL OR rating_delta BETWEEN -100 AND 100),
  league           VARCHAR(16)
                     CHECK (league IS NULL OR league IN ('bronze', 'silver', 'gold', 'diamond', 'elite')),
  duration_ms      INTEGER
                     CHECK (duration_ms IS NULL OR duration_ms BETWEEN 0 AND 3600000),
  language         VARCHAR(2)   NOT NULL DEFAULT 'en'
                     CHECK (language IN ('en', 'ro')),
  receipt_id       VARCHAR(64)
                     CHECK (receipt_id IS NULL OR char_length(receipt_id) BETWEEN 1 AND 64),
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 9. match_participants  (normalized from Firestore matches.participantIds[])
-- Note: player_uid has no FK because matches may include guest/bot IDs.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS match_participants (
  match_id    VARCHAR(128) NOT NULL
                REFERENCES matches(id) ON DELETE CASCADE,
  player_uid  VARCHAR(128) NOT NULL
                CHECK (char_length(player_uid) BETWEEN 1 AND 128),
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  PRIMARY KEY (match_id, player_uid)
);

-- ----------------------------------------------------------------------------
-- 10. moderation_reports  (Firestore: /moderation_reports/{reportId})
-- Player-submitted username and content moderation reports for admins.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS moderation_reports (
  id               VARCHAR(128) PRIMARY KEY
                     CHECK (id ~ '^[a-zA-Z0-9_-]{1,128}$'),
  target_uid       VARCHAR(128) NOT NULL
                     CHECK (target_uid ~ '^[a-zA-Z0-9_-]{1,128}$'),
  target_username  VARCHAR(32)  NOT NULL
                     CHECK (char_length(target_username) BETWEEN 1 AND 32),
  reason           VARCHAR(240) NOT NULL
                     CHECK (char_length(reason) BETWEEN 3 AND 240),
  reported_by      VARCHAR(128) NOT NULL
                     REFERENCES users_public(uid) ON DELETE CASCADE,
  status           VARCHAR(16)  NOT NULL DEFAULT 'open'
                     CHECK (status IN ('open', 'resolved', 'dismissed')),
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 11. trivia_packs  (Firestore: /trivia_packs/{packId})
-- Player-created custom trivia decks playable in solo and multiplayer rooms.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS trivia_packs (
  id           VARCHAR(128) PRIMARY KEY
                 CHECK (id ~ '^[a-zA-Z0-9_-]{1,128}$'),
  owner_id     VARCHAR(128) NOT NULL
                 REFERENCES users_public(uid) ON DELETE CASCADE,
  owner_name   VARCHAR(24)  NOT NULL
                 CHECK (char_length(owner_name) BETWEEN 2 AND 24),
  title        VARCHAR(64)  NOT NULL
                 CHECK (char_length(title) BETWEEN 2 AND 64),
  description  VARCHAR(200) NOT NULL DEFAULT '',
  category     VARCHAR(64)  NOT NULL
                 CHECK (char_length(category) BETWEEN 2 AND 64),
  is_public    BOOLEAN      NOT NULL DEFAULT FALSE,
  questions    JSONB        NOT NULL
                 CHECK (jsonb_typeof(questions) = 'array'
                        AND jsonb_array_length(questions) BETWEEN 4 AND 20),
  play_count   INTEGER      NOT NULL DEFAULT 0
                 CHECK (play_count BETWEEN 0 AND 1000000),
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 12. reward_receipts  (Firestore: /reward_receipts/{receiptId})
-- Server-only signed idempotency receipts preventing duplicate match rewards.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reward_receipts (
  receipt_id    VARCHAR(64)  PRIMARY KEY
                  CHECK (receipt_id ~ '^[a-zA-Z0-9_-]{8,64}$'),
  uid           VARCHAR(128) NOT NULL
                  REFERENCES users_public(uid) ON DELETE CASCADE,
  match_id      VARCHAR(64)  NOT NULL
                  CHECK (char_length(match_id) BETWEEN 2 AND 64),
  q_coins       INTEGER      NOT NULL
                  CHECK (q_coins >= 0),
  xp            INTEGER      NOT NULL
                  CHECK (xp >= 0),
  rating_delta  SMALLINT     NOT NULL DEFAULT 0
                  CHECK (rating_delta BETWEEN -100 AND 100),
  signature     VARCHAR(128) NOT NULL
                  CHECK (char_length(signature) BETWEEN 32 AND 128),
  claimed_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (uid, match_id)
);

-- ----------------------------------------------------------------------------
-- 13. notifications  (Firestore: /notifications/{notificationId})
-- Recipient-scoped invite, rematch, turn reminder, and seasonal notifications.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
  id             VARCHAR(128) PRIMARY KEY
                   CHECK (id ~ '^[a-zA-Z0-9_-]{1,128}$'),
  recipient_uid  VARCHAR(128) NOT NULL
                   REFERENCES users_public(uid) ON DELETE CASCADE,
  type           VARCHAR(24)  NOT NULL
                   CHECK (type IN (
                     'room_invite',
                     'rematch_invite',
                     'turn_reminder',
                     'season_reward',
                     'tournament'
                   )),
  title          VARCHAR(100) NOT NULL
                   CHECK (char_length(title) BETWEEN 1 AND 100),
  body           VARCHAR(240) NOT NULL
                   CHECK (char_length(body) BETWEEN 1 AND 240),
  room_code      VARCHAR(12)  NOT NULL DEFAULT '',
  deep_link      VARCHAR(200) NOT NULL DEFAULT '',
  read           BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Indexes (mirrors firestore.indexes.json + primary application query paths)
-- ============================================================================

-- Leaderboards & player search (firestore.indexes.json #1, #2)
CREATE INDEX IF NOT EXISTS idx_users_public_banned_mmr
  ON users_public (is_banned ASC, mmr DESC);

CREATE INDEX IF NOT EXISTS idx_users_public_banned_points
  ON users_public (is_banned ASC, total_points DESC);

CREATE INDEX IF NOT EXISTS idx_users_public_league_mmr
  ON users_public (league, mmr DESC);

CREATE INDEX IF NOT EXISTS idx_users_public_username_lower
  ON users_public (LOWER(username));

-- Case-insensitive email lookup
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_private_email_lower
  ON users_private (LOWER(email));

-- Reverse friend lookup
CREATE INDEX IF NOT EXISTS idx_user_friends_friend
  ON user_friends (friend_uid);

-- Active push tokens per user
CREATE INDEX IF NOT EXISTS idx_push_tokens_uid_enabled
  ON push_tokens (uid, enabled);

-- Enabled categories
CREATE INDEX IF NOT EXISTS idx_categories_enabled
  ON categories (enabled);

-- Question bank filtering & duplicate detection
CREATE INDEX IF NOT EXISTS idx_questions_filter
  ON questions (status, language, category, difficulty);

CREATE INDEX IF NOT EXISTS idx_questions_normalized_hash
  ON questions (normalized_hash);

-- Match history & participant lookups (firestore.indexes.json #3)
CREATE INDEX IF NOT EXISTS idx_matches_owner_created
  ON matches (owner_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_matches_room_code
  ON matches (room_code);

CREATE INDEX IF NOT EXISTS idx_matches_receipt_id
  ON matches (receipt_id)
  WHERE receipt_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_match_participants_player_created
  ON match_participants (player_uid, created_at DESC);

-- Moderation queue
CREATE INDEX IF NOT EXISTS idx_moderation_reports_status_created
  ON moderation_reports (status, created_at DESC);

-- Public & owned trivia packs (firestore.indexes.json #4)
CREATE INDEX IF NOT EXISTS idx_trivia_packs_public_updated
  ON trivia_packs (is_public ASC, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_trivia_packs_owner_updated
  ON trivia_packs (owner_id, updated_at DESC);

-- Reward receipt history
CREATE INDEX IF NOT EXISTS idx_reward_receipts_uid_claimed
  ON reward_receipts (uid, claimed_at DESC);

-- Recipient notifications & unread counter (firestore.indexes.json #5)
CREATE INDEX IF NOT EXISTS idx_notifications_recipient_created
  ON notifications (recipient_uid ASC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_unread
  ON notifications (recipient_uid)
  WHERE read = FALSE;

-- ============================================================================
-- Triggers: auto-maintain updated_at columns
-- ============================================================================

DROP TRIGGER IF EXISTS trg_users_public_updated_at ON users_public;
CREATE TRIGGER trg_users_public_updated_at
  BEFORE UPDATE ON users_public
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_users_private_updated_at ON users_private;
CREATE TRIGGER trg_users_private_updated_at
  BEFORE UPDATE ON users_private
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_push_tokens_updated_at ON push_tokens;
CREATE TRIGGER trg_push_tokens_updated_at
  BEFORE UPDATE ON push_tokens
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_categories_updated_at ON categories;
CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON categories
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_questions_updated_at ON questions;
CREATE TRIGGER trg_questions_updated_at
  BEFORE UPDATE ON questions
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_trivia_packs_updated_at ON trivia_packs;
CREATE TRIGGER trg_trivia_packs_updated_at
  BEFORE UPDATE ON trivia_packs
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================================
-- Seed Data: DEFAULT_CATEGORIES (from src/shared/constants.ts)
-- ============================================================================

INSERT INTO categories (id, name, description, accent, enabled)
VALUES
  ('general-knowledge', 'General Knowledge', 'Everyday facts, world records, and surprising truths.', '#3B82F6', TRUE),
  ('geography',         'Geography',         'Capitals, borders, oceans, and remarkable landmarks.',   '#22D3EE', TRUE),
  ('history',           'History',           'Empires, revolutions, turning points, and pioneers.',    '#F5B731', TRUE),
  ('science',           'Science',           'Physics, chemistry, biology, and cosmic discoveries.',   '#38BDF8', TRUE),
  ('technology',        'Technology',        'Computing milestones, AI, networks, and engineering.',   '#6366F1', TRUE),
  ('movies-and-tv',     'Movies and TV',     'Cinema classics, directors, series, and awards.',        '#D946EF', TRUE),
  ('music',             'Music',             'Genres, composers, iconic albums, and stage legends.',   '#EC4899', TRUE),
  ('sports',            'Sports',            'Championships, rules, athletes, and Olympic moments.', '#10B981', TRUE),
  ('gaming',            'Gaming',            'Consoles, esports, iconic franchises, and game lore.',   '#8B5CF6', TRUE),
  ('literature',        'Literature',        'Novels, poets, playwrights, and literary worlds.',       '#F97316', TRUE),
  ('art-and-culture',   'Art and Culture',   'Painting, architecture, mythology, and traditions.',     '#E879F9', TRUE),
  ('nature',            'Nature',            'Wildlife, ecosystems, climate, and earth wonders.',      '#34D399', TRUE)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- Security / Row Level Security (RLS) Guidance for Supabase / Multi-Tenant PG
-- ============================================================================
-- If exposing this database directly to clients (e.g. via Supabase PostgREST),
-- enable Row Level Security on every table and isolate private tables so only
-- the owning authenticated user or server service role can access them:
--
--   ALTER TABLE users_public       ENABLE ROW LEVEL SECURITY;
--   ALTER TABLE users_private      ENABLE ROW LEVEL SECURITY; -- owner/admin only
--   ALTER TABLE admins             ENABLE ROW LEVEL SECURITY; -- admin/service only
--   ALTER TABLE user_friends       ENABLE ROW LEVEL SECURITY; -- owner only
--   ALTER TABLE push_tokens        ENABLE ROW LEVEL SECURITY; -- owner/admin only
--   ALTER TABLE categories         ENABLE ROW LEVEL SECURITY; -- public read enabled
--   ALTER TABLE questions          ENABLE ROW LEVEL SECURITY; -- public read approved
--   ALTER TABLE matches            ENABLE ROW LEVEL SECURITY; -- participants/admin
--   ALTER TABLE match_participants ENABLE ROW LEVEL SECURITY; -- participants/admin
--   ALTER TABLE moderation_reports ENABLE ROW LEVEL SECURITY; -- insert auth, read admin
--   ALTER TABLE trivia_packs       ENABLE ROW LEVEL SECURITY; -- public or owner/admin
--   ALTER TABLE reward_receipts    ENABLE ROW LEVEL SECURITY; -- read owner, write service only
--   ALTER TABLE notifications      ENABLE ROW LEVEL SECURITY; -- read/mark-read owner, write service only
--
-- Keep `users_private`, `admins`, `push_tokens`, `reward_receipts`, and
-- `moderation_reports` strictly inaccessible to anonymous or cross-tenant users.
-- ============================================================================

COMMIT;
