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

**Up to date as of December 2026:** 87 titles, through *Avengers: Doomsday* (Dec 18, 2026) and *Avengers: Secret Wars* (Dec 17, 2027).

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

## ✨ Features

* **🧠 Essential vs. Optional:** Every title is tagged the same way in every view. **Essential** titles carry the Infinity and Multiverse Sagas; **Optional** ones add depth.
* **📊 Smart progress:** Separate bars for the essential storyline and the whole list. Unreleased titles are not counted until they come out.
* **▶️ Up Next:** Shows the next unwatched title in the current order that matches your search and filters, with a one-tap "Watched" button.
* **⏳ Release countdown:** Upcoming titles show a countdown and can't be marked watched before release.
* **🔎 Search & filters:** Instant search (press <kbd>/</kbd>), filters for *Essential only*, *Hide watched* and format (Movie, Series, Defenders, Animation, One-Shot, Special).
* **✅ Per-phase controls:** Each phase or era shows its own progress, can be collapsed, and can be marked watched in one click (only the titles your filters show, with Undo).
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

**Adding or updating a title** only means editing `assets/data.js`. All four views update automatically. Never change an existing `id`, because saved progress is keyed on it.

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