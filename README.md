# AI Memory Companion

A React Native / Expo application that leverages AI-driven memory profiles to assist individuals
living with Alzheimer's disease and their caregivers. The app offers contextual reminders,
personalized conversation starters, and a lightweight knowledge base—all delivered directly on a
mobile device.

---

## Table of Contents
1. [Project Overview](#project-overview)
2. [Demo](#demo)
3. [Features](#features)
4. [Tech Stack](#tech-stack)
5. [Getting Started](#getting-started)
6. [Project Structure](#project-structure)
7. [Roadmap](#roadmap)
8. [Contributing](#contributing)
9. [Contact](#contact)

---

## Project Overview
Caring for loved ones with Alzheimer's often requires constant repetition of key information and
context. *AI Memory Companion* aims to reduce that cognitive load by maintaining personalized
"memory profiles." Each profile stores relevant background details—interests, recent events, and
important facts—so the app can generate meaningful prompts and conversational cues.

The project is currently in active development and serves as a demonstration of:
- React Native architecture with Expo Router.
- TypeScript-first component design.
- Simple local persistence of structured context using `AsyncStorage`.
- Modular profile switching for quick prototyping of AI memory scenarios.

## Demo
Screenshots and a short video walkthrough will be added in a future update. To see the app in
action today, follow the instructions in [Getting Started](#getting-started).

## Features
- **Personalized Memory Profiles** — Switch between demo users (`default`, `john`, `sarah`) to load
tailored conversational context.
- **Chatbot-Style Interface** — Engage in discussion with memory-aware responses (currently stubbed;
GPT integration planned).
- **Local Storage** — Persist the last-used profile and its data with minimal overhead.
- **TypeScript Components** — Strongly typed UI and data utilities for confidence during refactors.

## Tech Stack
| Category | Libraries / Tools |
|----------|-------------------|
| Framework | React Native ➜ Expo |
| Language  | TypeScript |
| UI Icons  | `@expo/vector-icons` (Ionicons) |
| Storage   | `@react-native-async-storage/async-storage` |
| Tooling   | Expo Router, ESLint, Prettier |

## Getting Started
### Prerequisites
- Node.js **18+** (LTS recommended)
- npm **9+** (or Yarn / pnpm)
- [Expo CLI](https://docs.expo.dev/workflow/expo-cli/) `npm install -g expo-cli`

### Installation & Running Locally
```bash
# 1. Clone repository
git clone https://github.com/yourusername/AI_Memory_Companion.git
cd AI_Memory_Companion

# 2. Install dependencies
npm install

# 3. Launch the development server
npx expo start
```
The Expo CLI will present a QR code; scan it with the *Expo Go* app or open in an emulator /
simulator.

## Project Structure
```
├── app/                 # Expo-router pages (entry point)
├── components/          # Reusable React Native UI & logic
├── data/                # Static JSON profiles + loader utilities
├── src/                 # Navigation helpers and misc code
├── GiggityAppExpo/      # Sandbox project (reference templates, not required for prod build)
├── package.json         # Top-level dependencies (minimal)
└── README.md            # You are here
```

## Roadmap
- [ ] Integrate OpenAI / local LLM for context-aware chat.
- [ ] Voice prompt and speech-to-text support.
- [ ] Secure cloud sync of memory profiles (end-to-end encryption).
- [ ] Accessibility review: larger fonts, high-contrast theme.
- [ ] Unit & E2E test suites.

## Contributing
Pull requests are welcome! If you have ideas for improving the experience or extending the app's
capabilities, feel free to open an issue first to discuss what you would like to change.

**To contribute:**
1. Fork the repository.
2. Create a feature branch: `git checkout -b feature/my-idea`.
3. Commit your changes with clear messages.
4. Push to your fork and open a pull request.

## Contact
Created and maintained by **[Your Name]** – feel free to reach out via
**email@example.com** or connect on [LinkedIn](https://www.linkedin.com/).

---

> © 2024 – All rights reserved by the author. No license is currently applied to this repository. 