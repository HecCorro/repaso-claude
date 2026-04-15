# Claude Certified Architect Foundations - Study Tool

An interactive study tool designed to help you prepare for the Claude Certified Architect Foundations exam. This application provides comprehensive flashcards, practice quizzes, and anti-pattern references covering all key domains of Claude development.

## Features

- **Interactive Flashcards (72 cards)**: Study cards organized by domain with progress tracking
  - Agentic Architecture
  - Tool Design & MCP
  - Claude Code
  - Claude Code CI/CD
  - Prompt Engineering
  - Context & Reliability

- **Practice Quiz (40 questions)**: Exam-style questions with detailed explanations

- **Anti-Patterns Reference (30 patterns)**: Common mistakes with correct approaches

- **Progress Tracking**: Track mastered cards and items to review

- **Domain Filtering**: Focus on specific topics or study all domains together

## Prerequisites

Before you begin, ensure you have the following installed on your system:

- **Node.js**: Version 14.0 or higher
- **npm**: Version 6.0 or higher (comes with Node.js)

To check your current versions:

```bash
node --version
npm --version
```

## Installation

1. Clone the repository:

```bash
git clone <repository-url>
cd repaso-claude
```

2. Install dependencies:

```bash
npm install
```

This will install all required packages including:
- React 19.2.5
- React DOM 19.2.5
- Testing libraries (@testing-library/react, @testing-library/jest-dom, @testing-library/user-event)
- Web Vitals

## Running the Application

### Development Mode

Start the development server:

```bash
npm start
```

The application will open automatically in your default browser at [http://localhost:3000](http://localhost:3000).

Features in development mode:
- Hot reloading (page automatically refreshes when you make changes)
- Error overlay in the browser for debugging
- Lint warnings in the console

### Production Build

Create an optimized production build:

```bash
npm run build
```

This command:
- Creates a `build` folder with production-ready files
- Minifies and optimizes all assets
- Generates hashed filenames for cache busting
- Optimizes React for best performance

To test the production build locally:

```bash
npx serve -s build
```

## Testing

Run the test suite:

```bash
npm test
```

This launches the test runner in interactive watch mode. Tests will automatically re-run when you modify files.

Press `a` to run all tests or `q` to quit the test runner.

## Project Structure

```
repaso-claude/
├── public/              # Static files
│   ├── index.html       # HTML template
│   ├── manifest.json    # PWA manifest
│   └── robots.txt       # SEO robots file
├── src/                 # Source files
│   ├── App.js           # Main application component
│   ├── App.css          # Application styles
│   ├── index.js         # Application entry point
│   ├── index.css        # Global styles
│   ├── App.test.js      # Component tests
│   ├── setupTests.js    # Test configuration
│   └── reportWebVitals.js  # Performance monitoring
├── package.json         # Dependencies and scripts
├── package-lock.json    # Locked dependency versions
├── .gitignore          # Git ignore rules
└── README.md           # This file
```

## Technologies Used

- **React 19.2.5**: UI library for building the interface
- **React Scripts 5.0.1**: Build tooling and development server
- **CSS Variables**: For dynamic theming
- **React Hooks**: useState, useMemo for state management
- **Testing Library**: For component testing

## Data Organization

The study material is organized into three main datasets within `App.js`:

1. **CARDS**: 72 flashcards across 6 domains
2. **QUIZ**: 40 multiple-choice questions with explanations
3. **ANTI**: 30 anti-patterns with correct approaches

Each domain has a unique color scheme for visual identification.

## Study Tips

1. Start with flashcards to learn core concepts
2. Use domain filters to focus on weaker areas
3. Mark cards as "Review again" to create a custom study queue
4. Take the practice quiz to test your knowledge
5. Review anti-patterns to avoid common mistakes
6. Aim for 72%+ on the quiz before taking the actual exam

## Browser Support

The application supports:
- Chrome (last version)
- Firefox (last version)
- Safari (last version)
- Edge (last version)

For production builds:
- Modern browsers with >0.2% market share
- Excludes dead browsers and Opera Mini

## Troubleshooting

### Port 3000 is already in use

If you see an error about port 3000 being in use, you can:
- Kill the process using port 3000
- Set a different port: `PORT=3001 npm start`

### Module not found errors

Try deleting `node_modules` and reinstalling:

```bash
rm -rf node_modules package-lock.json
npm install
```

### Build fails

Ensure you have enough disk space and try:

```bash
npm run build -- --max_old_space_size=4096
```

## Contributing

When contributing to this project:
1. Ensure all content is verified against official Claude documentation
2. Maintain consistent formatting for flashcards and quiz questions
3. Test thoroughly before committing changes
4. Follow the existing code style and component structure

## Learn More

- [Create React App Documentation](https://facebook.github.io/create-react-app/docs/getting-started)
- [React Documentation](https://react.dev/)
- [Claude API Documentation](https://docs.anthropic.com/)

## License

This project is for educational purposes.
