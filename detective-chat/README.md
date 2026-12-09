# 偵探聊天室 (Detective Chatroom)

Solve murder mysteries in a chat app. All cases and characters are original.

- **FILE 01 午後列車的消失毒杯**: a jeweller is poisoned on a sightseeing train, but his cup has no poison in it.
- **FILE 02 霧鐘山莊殺人事件**: snowed in at a mountain manor, the bell rings three times and the owner is found dead in a locked bell tower.

How to play: open 現場調查 to investigate, open a suspect to question them. Answers can give you clues (📒), and clues
unlock new questions. When you're ready, 🔎 指認兇手: name the culprit and explain how it was done. Fewer wrong
accusations and more clues found earn more stars. Progress is saved in `localStorage`.

## AI free questions (optional)

With Anthropic credentials on the dev server (`ANTHROPIC_API_KEY`, or an `ant auth login` profile), a text box lets you
ask suspects anything; Claude answers in character from the case's script and may hand over clues the script allows.
Without credentials the box is hidden and the scripted questions are enough to solve every case.

```sh
npm install
npm run dev        # play
npm test           # unit tests (engine, case data, AI endpoint with a stubbed client)
npm run test:e2e   # Playwright browser tests (the AI endpoint is mocked)
```
