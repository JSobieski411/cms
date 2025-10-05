# Cognitive Macro System for Cursor

An advanced AI-assisted workflow automation extension that brings split-mode processing and session reflection capabilities to Cursor (VS Code).

## Features

### 🎯 Split Mode (`/splt`)
Interactive user/AI processing with feedback loops:
- **Human-first sensemaking** - Captures lived experience and intuition
- **AI structural analysis** - Provides technical insights and concrete actions
- **Influence tracking** - Measures user feedback impact
- **Seamless macro integration** - Combines macros with AI processing

### 📊 Session Reflection (`/reflectSession`)
Comprehensive analytics and insights:
- **Usage statistics** - Events, macros, and influence patterns
- **Performance insights** - Session duration and activity trends
- **Recommendations** - Workflow optimization suggestions
- **Historical tracking** - Persistent session data across restarts

### 🔧 Macro System
Dynamic macro creation and execution:
- **JavaScript expressions** - Define macros using `text` parameter
- **Built-in macros** - `/normal`, `/distort`, `/critique`, `/map`, `/reflect`
- **Persistent storage** - Macros saved across sessions
- **Interactive definition** - Guided macro creation through UI

## Installation

1. **Clone or download** this repository
2. **Install dependencies**:
   ```bash
   npm install
   ```
3. **Compile TypeScript**:
   ```bash
   npm run compile
   ```
4. **Open in Cursor**:
   - Open the project folder in Cursor
   - Press `F5` to launch extension development host
   - The extension will be loaded in a new window

## Usage

### Quick Start

1. **Open Command Palette** (`Ctrl+Shift+P`)
2. **Try Split Mode**:
   - Run `Cognitive Macro: Split Mode`
   - Enter text like `"Analyze this project structure"`
   - Review the user stream output
   - Use `Cognitive Macro: Continue AI` to provide feedback

3. **View Analytics**:
   - Run `Cognitive Macro: Reflect Session`
   - See comprehensive session insights

4. **Create Custom Macros**:
   - Run `Cognitive Macro: Define Macro`
   - Enter macro name (starting with `/`)
   - Define JavaScript expression using `text` parameter

### Commands

| Command | Description |
|---------|-------------|
| `Cognitive Macro: Split Mode` | Start interactive user/AI processing |
| `Cognitive Macro: Reflect Session` | Show session analytics and insights |
| `Cognitive Macro: Define Macro` | Create a new macro |
| `Cognitive Macro: List Macros` | Show all available macros |
| `Cognitive Macro: Continue AI` | Provide feedback to continue AI processing |

### Example Macros

```javascript
// Text transformation
text.toUpperCase() + " [PROCESSED]"

// Analysis with formatting
`[ANALYSIS] ${text}\n- Key points: ${text.split(' ').slice(0, 3).join(', ')}\n- Length: ${text.length} chars`

// Risk assessment
`[RISK ANALYSIS]\nInput: ${text}\nRisk Level: ${text.length > 100 ? 'HIGH' : text.length > 50 ? 'MEDIUM' : 'LOW'}\nConcerns: ${text.includes('security') ? 'Security implications noted' : 'No immediate security concerns'}`
```

### Configuration

Access extension settings via:
- **File > Preferences > Settings**
- Search for "Cognitive Macro"

Available settings:
- `cognitive-macro.enableSystemSplit` - Enable system-wide split mode
- `cognitive-macro.autoReflect` - Auto-show reflection after macro executions

## Architecture

### Core Components

- **`CognitiveMacroSystem`** - Main class managing all functionality
- **Session Management** - Persistent logging and state tracking
- **Macro Engine** - Dynamic JavaScript expression evaluation
- **Split Processing** - User/AI interaction coordination
- **Reflection Engine** - Analytics and insight generation

### Data Flow

```
User Input → Split Mode → User Stream → User Feedback → AI Processing → Macro Application → Session Logging → Reflection
```

### File Structure

```
├── src/
│   ├── extension.ts           # Extension activation and command registration
│   └── cognitiveMacroSystem.ts # Core functionality implementation
├── out/                       # Compiled JavaScript (generated)
├── package.json              # Extension manifest
├── tsconfig.json            # TypeScript configuration
└── README.md               # This file
```

## Technical Details

### Session Persistence
- Session data stored in `.cognitive-session.json` in workspace root
- Automatic save/load on extension activation/deactivation
- Event history limited to 1000 entries for performance

### Security Considerations
- Macro expressions use `Function` constructor (safer than `eval`)
- Input validation for macro names and expressions
- No arbitrary code execution from external sources

### Performance Optimizations
- Event history pruning to prevent memory issues
- Asynchronous processing for UI responsiveness
- Efficient session data serialization

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For issues, questions, or feature requests:
1. Check existing issues in the repository
2. Create a new issue with detailed description
3. Provide example usage and expected behavior

---

**Built with ❤️ for enhanced AI-human collaboration in Cursor**

