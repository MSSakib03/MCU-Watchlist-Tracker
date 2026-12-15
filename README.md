<div align="center">

# 🎬 MCU Watchlist Tracker
**The Ultimate, Auto-Saving Marvel Cinematic Universe Database & Tracker**

[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)]()
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)]()
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)]()
[![Open Source](https://img.shields.io/badge/Open_Source-Yes-brightgreen?style=for-the-badge)]()

*Track your journey through the Multiverse. Zero dependencies, 100% local storage, pure cinematic experience.*

### 🚀 [CLICK HERE FOR LIVE DEMO](https://mssakib03.github.io/MCU-Watchlist-Tracker/)

</div>

---

## 📸 Interface Preview
<div align="center">
  <img src="https://github.com/user-attachments/assets/400a1c19-8d5e-439d-9237-13ce5e978c6e" alt="MCU Tracker Main UI" width="48%">
  <img src="https://github.com/user-attachments/assets/0fca2b38-58f1-4c36-90c0-67d098b774b3" alt="MCU Chronological UI" width="48%">
</div>

---

## 🌟 Why This Tracker?
The Marvel Cinematic Universe is massive. Figuring out what to watch, what is optional, and what order to watch them in can be overwhelming. This project solves that with **four tracker views and a visual map**, from casual movie-goers to hardcore completionists.

Your progress is saved in your browser's local storage and **shared across every view**: mark a title watched once and it shows as watched everywhere. No sign-ups, no servers.

**Up to date as of December 2026:** 87 titles (31 essential), through *Avengers: Doomsday* (Dec 18, 2026) and *Avengers: Secret Wars* (Dec 17, 2027).

---

## 🗺️ Choose Your Journey (Live Links)

| Tracker Version | Best For... | Content Included | Live Link |
| :--- | :--- | :--- | :--- |
| **1. Movies + Series** | The Balanced Fan | Movies + live-action Disney+ series | [🌐 View Movies + Series](https://mssakib03.github.io/MCU-Watchlist-Tracker/) |
| **2. Movies Only** | The Casual Viewer | Theatrical movies only | [🌐 View Movies Only](https://mssakib03.github.io/MCU-Watchlist-Tracker/movies-only.html) |
| **3. The Completionist** | The Hardcore Fan | Movies, series, Defenders Saga, animation, specials, One-Shots | [🌐 View Completionist](https://mssakib03.github.io/MCU-Watchlist-Tracker/completionist.html) |
| **4. Chronological** | The Timeline Nerd | Everything, in Marvel's official in-universe order | [🌐 View Chronological](https://mssakib03.github.io/MCU-Watchlist-Tracker/chronological.html) |
| **5. Thematic Flowchart** | The Visual Learner | Visual narrative tree & connections | [🗺️ View Flowchart](https://mssakib03.github.io/MCU-Watchlist-Tracker/flowchart.html) |

*(Want the full flowchart offline? [View the flowchart image](./flowchart.png).)*

---

## 📦 What Counts as MCU Here

The list follows Marvel's official Disney+ timeline of the MCU:

| Included | Titles |
| :--- | :--- |
| 🎬 Movies | 40 Marvel Studios films, *Iron Man* (2008) to *Avengers: Secret Wars* (2027) |
| 📺 Disney+ series | 17 live-action seasons, from *WandaVision* (2021) to *Daredevil: Born Again* Season 3 (2027) |
| 🟥 Defenders Saga | All 13 Netflix seasons: *Daredevil*, *Jessica Jones*, *Luke Cage*, *Iron Fist*, *The Defenders*, *The Punisher* |
| 🎨 Animation | 9 seasons: *What If...?*, *I Am Groot*, *Your Friendly Neighborhood Spider-Man*, *Eyes of Wakanda*, *Marvel Zombies* |
| ✨ Specials & One-Shots | 3 specials and the 5 Marvel One-Shots |

**Not included (yet):** the older Marvel Television shows (*Agents of S.H.I.E.L.D.*, *Agent Carter*, *Inhumans*, *Runaways*, *Cloak & Dagger*, *Helstrom*), Fox's *X-Men* films and Sony's *Spider-Man* and *Venom* films. Marvel's official timeline leaves them out, even where a later MCU film brings their characters in.

---

## ✨ Features

* **🧠 Essential vs. Optional:** Every title is tagged the same way in every view. **Essential** titles carry the Infinity and Multiverse Sagas; **Optional** ones add depth.
* **📊 Smart progress:** Separate bars for the essential storyline and the whole list. Unreleased titles are not counted until they come out.
* **▶️ Up Next:** Shows the next unwatched title in the current order that matches your search and filters, with a one-tap "Watched" button.
* **⏳ Release countdown:** Upcoming titles show a countdown for the current view and can't be marked watched before release. The page refreshes itself after midnight, so a new release unlocks on its day.
* **🔎 Search & filters:** Instant search (press <kbd>/</kbd>), filters for *Essential only*, *Hide watched* and format (Movie, Series, Defenders, Animation, One-Shot, Special).
* **✅ Per-phase controls:** Each phase or era shows its own progress, can be collapsed, and can be marked watched in one click (only the titles your filters show, with Undo).
* **♻️ Old progress kept:** Marks saved by the older version of the site are carried over to the new titles automatically, once.
* **⚠️ Storage warning:** If your browser blocks saving (for example in some private modes), the site tells you instead of losing marks silently.
* **💾 Backup & restore:** Export your progress to a JSON file and import it on another browser or device; importing adds to the marks already there. You can also copy a progress summary to share.
* **🔄 Live sync between tabs:** Changes in one open tab show up in the others right away.
* **🗺️ Visual narrative tree:** A pure HTML/CSS flowchart of the branching storylines. It scales to fit your screen and scrolls sideways on phones.
* **📱 Responsive & accessible:** Works on phones, keyboard-friendly, with screen-reader labels and reduced-motion support.

---

## 🧱 Project Structure

```
index.html            Movies + Series view
movies-only.html      Movies Only view
completionist.html    Completionist view
chronological.html    Chronological view
flowchart.html        Thematic flowchart
assets/data.js        ← every title lives here (one source of truth)
assets/app.js         tracker logic (rendering, progress, filters, backup)
assets/nav.js         shared site header
assets/base.css       shared design tokens, header, footer
assets/tracker.css    tracker page styles
```

**Adding or updating a title** means editing `assets/data.js`; all four tracker views update automatically. Each title has:

| Field | Meaning |
| :--- | :--- |
| `id` | Storage id. Never change an existing one, because saved progress is keyed on it. |
| `title`, `date` | Display title and US release date (`YYYY-MM-DD`, or `YYYY-MM` / `YYYY` when the day isn't known yet) |
| `type` | `movie`, `series`, `defenders`, `animation`, `short` or `special` |
| `phase`, `main` | Marvel Studios phase (1–6) and whether the title is essential |
| `chrono`, `era`, `setIn` | In-universe order, era and setting for the Chronological view |
| `note` | Optional one-line context |

If you split or merge titles, add the old id to `MCU_LEGACY_IDS` so people's existing marks move with it. The flowchart (`flowchart.html`) is written by hand, so update it too when a title changes its place in the story.

---

## 🚀 How to Run Locally

No build step, no dependencies.

1. Download or clone this repository.
2. Open any `.html` file (e.g. `index.html`) in your browser.

---

<div align="center">
  <p>Crafted with 💡 by <b>MS Sakib</b></p>
  <p><i>Disclaimer: This is a fan-made project. Marvel, MCU, and all related character names and titles are trademarks of Marvel Studios and The Walt Disney Company.</i></p>
</div>