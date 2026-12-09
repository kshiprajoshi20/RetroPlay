# 🎮 RetroPlay – Dual Mode Arcade Gaming

RetroPlay is a browser-based retro gaming platform that combines classic arcade experiences with hardware interaction. It allows users to enjoy games through both software-based controls and a physical hardware controller.

The project explores the integration of web technologies and embedded systems to create an interactive gaming experience.

## 🌐 Live Website

**[Play RetroPlay](https://kshiprajoshi20.github.io/RetroPlay/)**

## 🕹️ Games Included

### 1. Pixel Adventure
- Mario-style platform adventure.
- 10 challenging levels.
- Collect coins and avoid enemies.
- Monsters move towards the player.
- Final boss challenge in Level 10.

### 2. Snake Eats
- Classic snake game with a retro design.
- 10 progressive difficulty levels.
- Eat food to grow the snake.
- Increasing speed and obstacles in later levels.

## 🎮 Two Ways to Play

### 1. Software Mode
Play directly through a web browser without additional hardware.

- Keyboard controls for desktop.
- On-screen touch controls for mobile.
- Background music and sound effects.
- Score and level tracking.

### 2. Hardware Mode
Play using a physical joystick connected to an Arduino UNO R4 Minima.

- Arduino reads joystick movements.
- Joystick inputs are sent to the computer through serial communication.
- The website receives inputs using the Web Serial API.
- Physical joystick movements control the games.

## 🔌 Hardware Components

- Arduino UNO R4 Minima
- Analog joystick module
- Jumper wires
- USB-C cable

### Joystick Connections

| Joystick Pin | Arduino UNO R4 Minima |
|---|---|
| GND | GND |
| +5V / VCC | 5V |
| VRx | A0 |
| VRy | A1 |
| SW | D2 |

## 🛠️ Technologies Used

**Software:**
- HTML5
- CSS3
- JavaScript
- HTML Canvas
- Web Audio API
- Web Serial API

**Hardware:**
- Arduino UNO R4 Minima
- Analog joystick module
- Arduino C++

## ✨ Key Features

- Dual-mode gaming: Software and Hardware.
- Two retro-inspired arcade games.
- Responsive interface for desktop and mobile.
- Keyboard, touch and physical joystick controls.
- Chiptune background music and sound effects.
- Multiple levels and increasing difficulty.

## 🚀 Future Improvements

- Complete hardware-software integration.
- Improved joystick responsiveness.
- Additional arcade games.
- More levels and gaming challenges.

## 👩‍💻 Developer

**KSHIPRA KSHITIJ JOSHI**

---

*RetroPlay is a personal project exploring browser-based game development and hardware-software integration using Arduino.*
