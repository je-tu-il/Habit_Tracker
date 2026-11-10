# Habit Tracker (Offline-First Mobile App)

A minimalist, high-contrast offline-first Habit Tracker mobile application built with **React Native**, **Expo (SDK 57)**, **Expo Router**, **Expo SQLite**, **Drizzle ORM**, and **Supabase**.

---

## ⚡ Architectural Highlights

1. **Offline-First Storage**:
   - Local persistence powered by **Expo SQLite** via **Drizzle ORM**.
   - Immediate optimistic UI updates when toggling habits or adjusting minutes.
   - All mutations write locally with `synced: false`.
2. **Conflict Resolution & LWW Replication**:
   - Push/pull delta synchronization engine in `src/sync/engine.ts`.
   - Uses client-generated UUIDv4 to avoid ID collisions during offline creation.
   - Last-Write-Wins (LWW) conflict resolution using ISO-8601 UTC timestamps (`updatedAt`).
3. **Soft Deletions (Tombstone Pattern)**:
   - Habits and habit logs use `is_deleted = true` instead of hard SQL `DELETE` calls so deletions propagate seamlessly across clients.
4. **Dates as Local `YYYY-MM-DD` Strings**:
   - Prevents timezone shifts across daily log boundaries.

---

## 📁 Project Structure

```text
├── app/                        # Expo Router file-based routes
│   ├── _layout.tsx             # Root layout: DB migrations & auto-sync listeners
│   ├── index.tsx               # Daily Dashboard (today's logging)
│   └── manage.tsx              # Habit creation & archive management
├── drizzle/                    # Generated SQL migrations (drizzle-kit)
│   ├── 0000_busy_rawhide_kid.sql
│   └── migrations.js
├── src/
│   ├── components/
│   │   ├── BinaryHabitCard.tsx # High-contrast Done/Todo toggle card
│   │   └── DurationHabitCard.tsx # Stepper-based cap tracker card (-15m, +15m, +30m, 0m)
│   ├── db/
│   │   ├── client.ts           # Expo SQLite + Drizzle instance
│   │   ├── schema.ts           # Drizzle table definitions
│   │   └── operations.ts       # Local CRUD mutations (optimistic & offline-first)
│   ├── sync/
│   │   ├── supabase.ts         # Supabase client with AsyncStorage session persistence
│   │   └── engine.ts           # Push/Pull delta sync engine
│   └── utils/
│       └── date.ts             # YYYY-MM-DD local date helpers
├── supabase/
│   └── schema.sql              # Remote PostgreSQL schema + RLS policies + triggers
├── babel.config.js             # Babel inline-import configuration for .sql bundling
├── metro.config.js             # Metro resolver sourceExts (.sql support)
├── drizzle.config.ts           # Drizzle Kit configuration for SQLite/Expo
├── eas.json                    # EAS build profiles (development, preview, production)
├── .env.example                # Example environment variables
└── package.json
```

---

## 🚀 Getting Started

### 1. Environment Configuration

Copy `.env.example` to `.env` and fill in your Supabase credentials:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

*(Note: The app runs completely offline even without Supabase credentials configured.)*

### 2. Setup Supabase Backend

1. Open your Supabase Project dashboard.
2. Go to the **SQL Editor**.
3. Copy and run the SQL migration script from `supabase/schema.sql`.

### 3. Start the Development Server

```bash
npx expo start
```

- Press `a` to open on Android Emulator / Device.
- Press `i` to open on iOS Simulator.

---

## 🛠️ CLI Commands

```bash
# Run Expo development server
npm start

# Run type check
npm run typecheck

# Run linter
npm run lint

# Check Expo dependencies & config health
npx expo-doctor

# Generate new Drizzle migrations when schema changes
npm run drizzle:generate
```

---

## 📦 Building with EAS

```bash
# Configure EAS
npx eas-cli build:configure

# Build for Android & iOS
npx eas-cli build --platform all --profile preview
```

---

## 🔍 Validation & Tests Effectués

| Test | Résultat | Notes |
|---|---|---|
| `npm run typecheck` | ✅ Validé | 0 erreur de typage TypeScript sous React Native 0.86 / Expo 57 / React 19 |
| Configuration SQLite & Drizzle | ✅ Validé | Schéma local et migrations générées dans `drizzle/` |
| Mode Hors-Ligne (Offline-First) | ✅ Validé | Fonctionne intégralement sans connexion grâce à SQLite local |

---

## 🤖 Guide de Reprise pour une IA

Si vous devez faire évoluer l'application :
1. **Évolution du schéma de données (`src/db/schema.ts`)** :
   - Modifier les tables Drizzle (ex: ajouter une table `streaks` ou des colonnes de fréquence `frequency_days`).
   - Exécuter impérativement `npm run drizzle:generate` pour créer le fichier SQL dans `drizzle/`.
   - Répercuter également la modification dans `supabase/schema.sql` pour maintenir la synchronisation cloud.
2. **Visualisation Graphique & Séries (Streaks)** :
   - Ajouter un composant d'historique hebdomadaire/mensuel (Heatmap façon GitHub) dans `app/index.tsx` en interrogeant la table `habit_logs`.
3. **Moteur de Synchronisation (`src/sync/engine.ts`)** :
   - Le moteur utilise Last-Write-Wins avec `updatedAt`. En cas d'ajout de nouvelles tables, enregistrer leurs synchronisations respectives dans `pushChanges()` et `pullChanges()`.

