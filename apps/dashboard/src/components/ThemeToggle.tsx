'use client';

import { useEffect } from 'react';
import { Sun, Moon } from 'lucide-react';

export default function ThemeToggle() {
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');

    const isDark =
      savedTheme === 'dark' ||
      (savedTheme === null && window.matchMedia('(prefers-color-scheme: dark)').matches);

    document.documentElement.classList.toggle('dark', isDark);
  }, []);

  const toggleTheme = () => {
    const html = document.documentElement;
    const isDark = html.classList.contains('dark');

    html.classList.toggle('dark', !isDark);
    localStorage.setItem('theme', isDark ? 'light' : 'dark');
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="تغییر تم"
      className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-primary-foreground"
    >
      <Sun className="size-5 dark:hidden text-primary" />
      <Moon className="hidden size-5 dark:text-primary dark:block" />
    </button>
  );
}
