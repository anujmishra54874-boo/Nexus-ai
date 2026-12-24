# Nexus AI — Personal Command Center

A local-first productivity workspace built with HTML, CSS and vanilla JavaScript.

## Features
- Overview dashboard with daily greeting and progress metrics
- Task manager: add, complete, prioritize, filter and delete tasks
- Daily planner with time blocks and a saved daily intention
- Notes library with search and delete controls
- Focus room with 25-minute focus, 5-minute short break and 15-minute long break presets
- Assistant preview with local workspace-aware demo responses
- JSON data export and import
- Dark and light appearance modes
- Responsive desktop, tablet and mobile layout

## Run locally
1. Download or clone this repository.
2. Open the folder in VS Code.
3. Open index.html in a browser, or use the Live Server extension.
4. No build step, package installation or API key is required.

## Privacy and storage
Tasks, notes, planner blocks, theme preference and focus totals are stored in this browser using localStorage. This frontend does not send them to a server. Clearing browser site data may erase them; use Export my data to keep a backup.

## AI status — important
The assistant is currently a local demo, not a real AI chatbot. It uses simple browser-side responses and does not call Claude, OpenAI or another model. A real model integration needs a backend server to protect API credentials, validate requests and apply usage limits. Never put private API keys in script.js, HTML or a public repository.

## Project structure
- index.html — application structure and views
- style.css — visual system and responsive styling
- script.js — state, local storage and interactions

## Roadmap
- [ ] Secure backend and optional AI provider integration
- [ ] Real AI chat with conversation history controls
- [ ] Voice input and text-to-speech
- [ ] Calendar integration with user permission
- [ ] Automated tests and accessibility review
- [ ] Optional installable PWA

## License
MIT