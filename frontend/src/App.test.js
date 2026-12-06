import { render, screen } from '@testing-library/react';
import App from './App';

test('renders SemSaver workspace', () => {
  render(<App />);
  expect(screen.getByText(/SemSaver/i)).toBeInTheDocument();
  expect(screen.getByText(/Ask your documents/i)).toBeInTheDocument();
});
