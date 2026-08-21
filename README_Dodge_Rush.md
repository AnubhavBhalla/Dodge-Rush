# Dodge Rush 🚀

Dodge Rush is a fast-paced browser arcade survival game built with **HTML, CSS, JavaScript, and HTML5 Canvas**.

The goal is simple: survive as long as possible, dodge increasingly difficult obstacle patterns, collect orbs, unlock random abilities, and try to earn a place on the **All-Time Top 5 leaderboard**.

The game is designed for both desktop and mobile, with keyboard controls on desktop and a virtual joystick + action button on mobile.

---

## 🎮 Features

- Fast-paced arcade survival gameplay
- One-life hardcore gameplay
- Progressive difficulty system
- Random obstacle events from higher levels
- Level-based background and obstacle colour changes
- Collectible orb system
- Random orb abilities
- Emoji character selection
- Desktop keyboard controls
- Mobile landscape mode
- Virtual analog joystick for mobile movement
- Dedicated Fire button for stored fireball abilities
- All-Time Top 5 leaderboard
- Supabase-powered persistent scores
- Responsive browser-based design
- No installation or account required to play

---

## ⚡ Orb Power System

Collecting orbs fills the **Orb Power meter**.

Every **10 collected orbs**, the player receives one random ability.

### Possible abilities

**+250 Points**  
Instantly adds 250 points to the current score.

**🔥 Fireballs**  
Stores a fire ability that can be activated manually.

When activated, two fireballs are launched forward and can destroy incoming obstacles.

- Desktop: press `Space`
- Mobile: tap the **Fire** button

**🛡 Shield**  
Activates a temporary shield that protects the player from collisions for a few seconds.

If the player receives another Fire reward while a Fire ability is already stored, bonus points are awarded instead.

---

## 🌪 Random Events

The game becomes more unpredictable as the player reaches higher levels.

Possible events include:

- Double obstacle waves
- Triple obstacle bursts
- Gate-style obstacle patterns
- Moving / drifting obstacle groups
- High-speed rush waves

Levels 1–2 are designed to introduce the gameplay, while Level 3 and above gradually become more chaotic.

---

## 🕹 Controls

### Desktop

| Action | Control |
|---|---|
| Move Up | `W` or `↑` |
| Move Down | `S` or `↓` |
| Move Left | `A` or `←` |
| Move Right | `D` or `→` |
| Use Stored Fire Ability | `Space` |
| Pause | `P` |

### Mobile

The game is designed to be played in **landscape orientation**.

- **Bottom-left:** Virtual analog joystick
- **Bottom-right:** Fire ability button

The character moves based on the direction and distance of the joystick.

---

## 👾 Characters

Players can choose from several emoji-based characters.

Current examples include:

- 🚀 Rocket
- 👾 Alien
- 🤖 Robot
- 🛸 UFO

Character selection is currently cosmetic and does not affect gameplay performance.

---

## 🏆 Leaderboard

Dodge Rush uses **Supabase** to provide a persistent online leaderboard.

Only the **five highest scores of all time** are shown.

After a run ends, players can choose:

1. Play Again
2. Submit to Leaderboard
3. Return to the main menu

The player is only asked for a name when submitting a score.

Names are limited to **15 characters**.

---

## 🛠 Tech Stack

- HTML5
- CSS3
- Vanilla JavaScript
- HTML5 Canvas
- Supabase
- Responsive Web Design

---

## 📁 Project Structure

```text
dodge-rush/
│
├── index.html
├── style.css
├── app.js
├── config.js
├── schema.sql
└── README.md
```

### `index.html`

Contains the main game interface and application structure.

### `style.css`

Contains the visual design, responsive layout, mobile controls, and game UI styles.

### `app.js`

Contains the main gameplay logic including:

- player movement
- obstacle spawning
- collision detection
- levels
- random events
- orb abilities
- fireballs
- shield
- leaderboard interaction
- mobile joystick controls

### `config.js`

Contains the Supabase project configuration.

### `schema.sql`

Contains the SQL required to create and secure the leaderboard database.

---

## 🚀 Running the Game Locally

Clone or download the repository.

```bash
git clone YOUR_REPOSITORY_URL
```

Open the project folder in VS Code.

For the best experience, use the **Live Server** extension.

Right-click:

```text
index.html
```

and select:

```text
Open with Live Server
```

The game should open in your browser.

Example:

```text
http://127.0.0.1:5500/
```

---

## 🗄 Supabase Setup

To enable the shared online leaderboard:

### 1. Create a Supabase project

Create a project through Supabase.

### 2. Run the database schema

Open:

```text
schema.sql
```

Copy its contents into:

```text
Supabase Dashboard
→ SQL Editor
→ New Query
```

Run the query.

This creates the leaderboard table and required security policies.

### 3. Configure Supabase

Open:

```text
config.js
```

Add your Supabase Project URL and Publishable Key.

```javascript
window.DODGE_RUSH_CONFIG = {
  supabaseUrl: "https://YOUR_PROJECT.supabase.co",
  supabasePublishableKey: "YOUR_PUBLISHABLE_KEY"
};
```

> Do not place a Supabase `service_role` or secret key inside client-side code.

### 4. Test

Run the game and submit a score.

Then check:

```text
Supabase
→ Table Editor
→ scores
```

The submitted score should appear in the table.

Refresh the game to confirm the leaderboard persists.

---

## 🌐 Deployment

Dodge Rush is a static browser application and can be hosted on services such as:

- GitHub Pages
- Netlify
- Vercel
- Cloudflare Pages
- cPanel / traditional web hosting

Make sure the following files are uploaded together:

```text
index.html
style.css
app.js
config.js
```

The Supabase database remains hosted separately and handles leaderboard persistence.

---

## 🔐 Security Note

The leaderboard uses Supabase Row Level Security policies to restrict database access.

However, because gameplay and score calculation currently happen in the browser, a technically experienced user could potentially manipulate a score using browser developer tools.

For a casual arcade project this is acceptable, but a highly competitive public leaderboard would ideally use server-side score verification or additional anti-cheat measures.

---

## 🧭 Future Improvements

Possible future additions include:

- Additional game modes
- More characters
- Character animations
- More obstacle types
- Additional orb abilities
- Sound effects and background music
- Boss / special event levels
- Achievements
- Daily challenges
- Player accounts
- Server-side score verification
- Expanded leaderboard categories

---

## 📄 License

This project is currently provided for learning, demonstration, and personal use.

If you plan to reuse or redistribute the project, please provide appropriate credit.

---

## 🎯 Project Goal

Dodge Rush was created as a lightweight browser arcade game that is easy to start, quick to replay, and progressively more challenging.

The project also demonstrates practical use of:

- JavaScript game logic
- Canvas rendering
- responsive web development
- mobile touch controls
- database integration
- Supabase security policies
- leaderboard systems
- deployment of a complete web application
